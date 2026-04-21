import { json } from "@react-router/node";
import type { LoaderFunctionArgs } from "@react-router/node";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const url = new URL(request.url);
  const field = url.searchParams.get("field");
  const value = url.searchParams.get("value");

  let query = "";
  if (value && value !== "all") {
    query = field === 'title' ? `title:*${value}*` : `${field}:${value}`;
  }

  const response = await admin.graphql(
    `#graphql
    query getCount($query: String) {
      productsCount(query: $query) {
        count
      }
    }`,
    { variables: { query } }
  );

  const { data } = await response.json();
  return json({ count: data?.productsCount?.count || 0 });
};