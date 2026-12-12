import { CircularLookupAdmin } from '@/pages/admin/circular-lookup-admin';
import { queryKeys, useAdminConstructionOperations } from '@/hooks/queries';
import { constructionOperationsService } from '@/services/test-lookups.service';

export function ConstructionOperationsAdminPage() {
  const query = useAdminConstructionOperations();
  return (
    <CircularLookupAdmin
      title="Construction operations"
      noun="operation"
      plural="operations"
      recordLabel="Construction operation"
      queryKey={queryKeys.adminConstructionOperations}
      query={query}
      description="# is the order shown in the operation dropdown — drag a row by its handle to reorder."
      deleteHint="This fails if it is still referenced."
      saveItem={(id, input) =>
        id
          ? constructionOperationsService.update(id, input)
          : constructionOperationsService.create(input)
      }
      deleteItem={(id) => constructionOperationsService.remove(id)}
    />
  );
}
