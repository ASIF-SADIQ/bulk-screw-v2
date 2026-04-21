import { useState, useEffect } from "react";
import { useLoaderData, useSubmit, useNavigation, useActionData } from "react-router";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { 
  Page, Layout, Card, BlockStack, Tabs, Box, Banner, Divider, List, Badge, InlineStack, Text 
} from "@shopify/polaris";

// --- CUSTOM IMPORTS ---
import { ProductBulkEditor } from "../components/ProductBulkEditor";
import { RecentJobsTable } from "../components/RecentJobsTable"; 
import db from "../db.server"; 

// --- 1. THE ACTION: Unified Execution & DB Logging ---
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const formData = await request.formData();
  
  const intent = formData.get("intent") as string;
  const value = formData.get("value") as string;
  const fField = formData.get("fField") as string;
  const fValue = formData.get("fValue") as string;

  // Build search query based on user filters
  let queryStr = "";
  if (fValue && fValue !== "all") {
    switch (fField) {
      case 'title':
        queryStr = `title:*${fValue}*`;
        break;
      case 'sku':
        queryStr = `sku:${fValue}`;
        break;
      case 'tag':
        queryStr = `tag:${fValue}`;
        break;
      default:
        queryStr = `${fField}:${fValue}`;
    }
  }

  // Fetch products matching the filter
  const response = await admin.graphql(
    `#graphql
    query getFiltered($query: String) { 
      products(first: 25, query: $query) { 
        edges { 
          node { 
            id title 
            variants(first: 1) { edges { node { id price } } } 
          } 
        } 
      } 
    }`,
    { variables: { query: queryStr } }
  );

  const { data } = await response.json();
  const products = data.products.edges;

  // --- EXECUTION LOOP ---
  for (const { node } of products) {
    const variantId = node.variants.edges[0]?.node?.id;
    
    switch (intent) {
      case "CHANGE_STATUS":
        if (!["ACTIVE", "DRAFT", "ARCHIVED"].includes(value.toUpperCase())) continue;
        await admin.graphql(
          `#graphql
          mutation pUpdate($input: ProductInput!) {
            productUpdate(input: $input) { product { id } }
          }`,
          { variables: { input: { id: node.id, status: value.toUpperCase() } } }
        );
        break;

      case "APPEND_TITLE":
        await admin.graphql(
          `#graphql
          mutation pUpdate($input: ProductInput!) {
            productUpdate(input: $input) { product { id } }
          }`,
          { variables: { input: { id: node.id, title: `${value} ${node.title}` } } }
        );
        break;

      case "PRICE_PERCENT":
        if (!variantId) continue; 
        const currentPrice = parseFloat(node.variants.edges[0].node.price || "0");
        const multiplier = 1 + (parseFloat(value) / 100);
        const newPrice = (currentPrice * multiplier).toFixed(2);
        
        await admin.graphql(
          `#graphql
          mutation vUpdate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
            productVariantsBulkUpdate(productId: $productId, variants: $variants) {
              product { id }
            }
          }`,
          { variables: { productId: node.id, variants: [{ id: variantId, price: newPrice }] } }
        );
        break;
    }
  }

  // ✅ PERSISTENCE: Save Job Record to Database
  const job = await db.job.create({
    data: {
      shop: session.shop,
      entity: "PRODUCT",
      intent: intent,
      filter: queryStr || "All Products",
      itemCount: products.length,
      status: "COMPLETED",
    }
  });

  return Response.json({ success: true, job });
};

// --- 2. THE LOADER: Fetching Products + Real History ---
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  
  try {
    // Fetch Products for the Live Preview
    const response = await admin.graphql(
      `#graphql 
      query { 
        products(first: 10) { 
          edges { 
            node { id title status } 
          } 
        } 
      }`
    );
    const responseJson = await response.json();

    // ✅ DATA RETRIEVAL: Fetch Recent Jobs for the Current Shop
    const jobs = await db.job.findMany({
      where: { shop: session.shop },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    return { 
      products: responseJson.data?.products?.edges || [], 
      jobs: jobs || [] 
    };
  } catch (error) {
    console.error("Loader failed:", error);
    return { products: [], jobs: [] };
  }
};

// --- 3. THE UI ---
export default function Index() {
  const { products, jobs } = useLoaderData<any>(); 
  const actionData = useActionData<typeof action>(); 
  const submit = useSubmit();
  const nav = useNavigation();
  const [selectedTab, setSelectedTab] = useState(0);

  const tabs = [
    { id: 'products', content: 'Products' },
    { id: 'orders', content: 'Orders' },
    { id: 'collections', content: 'Collections' },
    { id: 'customers', content: 'Customers' },
    { id: 'import', content: 'Import' },
    { id: 'export', content: 'Export' },
  ];

  const [showSuccess, setShowSuccess] = useState(false);

  // Trigger success banner when action finishes
  useEffect(() => {
    if (actionData?.success) {
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [actionData]);

  return (
    <Page title="EditEngine | Bulk Editor Suite" fullWidth>
      <BlockStack gap="500">
        <Banner title="Enterprise Plan: Professional Edits Active" tone="info" />
        
        {showSuccess && (
          <Banner 
            title={`Success: Processed ${actionData?.job?.itemCount || 0} items!`} 
            tone="success" 
            onDismiss={() => setShowSuccess(false)} 
          />
        )}

        <Tabs tabs={tabs} selected={selectedTab} onSelect={setSelectedTab}>
          <Box paddingBlockStart="400">
            <Layout>
              <Layout.Section>
                {selectedTab === 0 && (
                  <ProductBulkEditor 
                    submit={submit} 
                    isUpdating={nav.state === "submitting"} 
                  />
                )}
                {selectedTab !== 0 && (
                  <Banner title="Module Coming Soon" tone="warning">
                    <p>We are currently building the {tabs[selectedTab].content} engine for your store.</p>
                  </Banner>
                )}
              </Layout.Section>

              <Layout.Section variant="oneThird">
                <Card>
                  <BlockStack gap="400">
                    <Text as="h2" variant="headingMd">📋 Live Preview</Text>
                    <List type="bullet">
                      {products.length > 0 ? (
                        products.map(({ node }: any) => (
                          <List.Item key={node.id}>
                            <InlineStack align="space-between">
                              <Text as="span" variant="bodySm">
                                {node.title.length > 15 ? `${node.title.substring(0, 12)}...` : node.title}
                              </Text>
                              <Badge tone={node.status === 'ACTIVE' ? 'success' : 'warning'}>
                                {node.status}
                              </Badge>
                            </InlineStack>
                          </List.Item>
                        ))
                      ) : (
                        <Text as="p" tone="subdued">No products found in preview.</Text>
                      )}
                    </List>
                  </BlockStack>
                </Card>
              </Layout.Section>
            </Layout>
          </Box>
        </Tabs>

        <Divider />
        
        {/* ✅ DYNAMIC HISTORY TABLE */}
        {jobs && jobs.length > 0 ? (
          <RecentJobsTable jobs={jobs} />
        ) : (
          <Card>
            <Box padding="600" textAlign="center">
              <BlockStack gap="200">
                <Text as="p" tone="subdued">No recent jobs found.</Text>
                <Text as="p" variant="bodySm">Run an edit to see your activity history logged here.</Text>
              </BlockStack>
            </Box>
          </Card>
        )}
      </BlockStack>
    </Page>
  );
}