import { IndexTable, Card, Text, Badge, Box } from "@shopify/polaris";

export function RecentJobsTable({ jobs }: { jobs: any[] }) {
  const resourceName = { singular: 'job', plural: 'jobs' };

  const rowMarkup = jobs.map(({ id, intent, itemCount, status, createdAt }, index) => (
    <IndexTable.Row id={id} key={id} position={index}>
      <IndexTable.Cell>
        <Text variant="bodyMd" fontWeight="bold">{intent.replace(/_/g, ' ')}</Text>
      </IndexTable.Cell>
      <IndexTable.Cell>{itemCount} items</IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={status === 'COMPLETED' ? 'success' : 'attention'}>{status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        {new Date(createdAt).toLocaleDateString()} {new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  return (
    <Card padding="0">
      <Box padding="400"><Text as="h2" variant="headingMd">📋 Recent Jobs</Text></Box>
      <IndexTable
        resourceName={resourceName}
        itemCount={jobs.length}
        headings={[
          { title: 'Action' },
          { title: 'Count' },
          { title: 'Status' },
          { title: 'Time' },
        ]}
        selectable={false}
      >
        {rowMarkup}
      </IndexTable>
    </Card>
  );
}