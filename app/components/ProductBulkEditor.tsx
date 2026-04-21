import { useState, useEffect } from "react";
import { useFetcher } from "react-router";
import { 
  Card, BlockStack, Text, InlineStack, Select, TextField, Button, Divider, Box, Badge 
} from "@shopify/polaris";
import { PRODUCT_FILTER_OPTIONS } from "../constants/productFilters";

export function ProductBulkEditor({ submit, isUpdating }: { submit: any, isUpdating: boolean }) {
  const [filterField, setFilterField] = useState("title");
  const [filterValue, setFilterValue] = useState("");
  const [selectedIntent, setSelectedIntent] = useState("CHANGE_STATUS");
  const [inputValue, setInputValue] = useState("");

  // INDUSTRY STANDARD: Use a fetcher for non-navigation data updates (Live Count)
  const fetcher = useFetcher<any>();

  // DEBOUNCE LOGIC: Prevents API overload by waiting for user to finish typing
  useEffect(() => {
    if (!filterValue) return;

    const delayDebounceFn = setTimeout(() => {
      fetcher.load(`/api/count?field=${filterField}&value=${filterValue}`);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [filterValue, filterField]);

  const matchCount = fetcher.data?.count ?? 0;
  const isCounting = fetcher.state === "loading";

  const handleRunAction = () => {
    submit(
      { 
        intent: selectedIntent, 
        value: inputValue, 
        fField: filterField, 
        fValue: filterValue 
      }, 
      { method: "POST" }
    );
  };

  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack align="space-between">
          <Text as="h2" variant="headingMd">🛠️ Products Bulk Command Center</Text>
          {/* LIVE MATCH COUNTER: Mirrors Altera's blue label */}
          {filterValue && (
            <Badge tone="info" progress={isCounting ? "partiallyComplete" : "complete"}>
              {isCounting ? "Calculating..." : `${matchCount.toLocaleString()} Products Matched`}
            </Badge>
          )}
        </InlineStack>
        
        <BlockStack gap="200">
          <Text as="h3" variant="headingSm">🔍 1. Filter Products to Edit</Text>
          <InlineStack gap="200">
            <div style={{ flex: 1 }}>
              <Select 
                label="Property" 
                options={PRODUCT_FILTER_OPTIONS} 
                onChange={setFilterField} 
                value={filterField} 
              />
            </div>
            <div style={{ flex: 2 }}>
              <TextField 
                label="Search Value" 
                value={filterValue} 
                onChange={setFilterValue} 
                placeholder="e.g. Summer, Bag, Draft..." 
                autoComplete="off" 
                helpText="Only products matching this filter will be modified."
              />
            </div>
          </InlineStack>
        </BlockStack>

        <Divider />

        <BlockStack gap="200">
          <Text as="h3" variant="headingSm">⚡ 2. Choose Modification</Text>
          <Select
            label="Action"
            options={[
              {label: 'Update Status (ACTIVE, DRAFT, ARCHIVED)', value: 'CHANGE_STATUS'},
              {label: 'Add Title Prefix', value: 'APPEND_TITLE'},
              {label: 'Adjust Price (%)', value: 'PRICE_PERCENT'},
            ]}
            onChange={setSelectedIntent}
            value={selectedIntent}
          />
          <TextField 
            label="New Value" 
            value={inputValue} 
            onChange={setInputValue} 
            placeholder="Enter value or percentage..."
            autoComplete="off" 
          />
        </BlockStack>

        <Button 
          variant="primary" 
          onClick={handleRunAction} 
          loading={isUpdating} 
          disabled={!inputValue || (filterValue && matchCount === 0)}
        >
          🚀 Run Filtered Bulk Edit
        </Button>
      </BlockStack>
    </Card>
  );
}