import { CircularLookupAdmin } from '@/pages/admin/circular-lookup-admin';
import { queryKeys, useAdminTestMaterials } from '@/hooks/queries';
import { testMaterialsService } from '@/services/test-lookups.service';

export function TestMaterialsAdminPage() {
  const query = useAdminTestMaterials();
  return (
    <CircularLookupAdmin
      title="Test materials"
      noun="material"
      plural="materials"
      recordLabel="Test material"
      queryKey={queryKeys.adminTestMaterials}
      query={query}
      showStandard
      description="# is the order shown in the material dropdown — drag a row by its handle to reorder. New materials are Standard by default."
      deleteHint="This fails if tests or chapter items still reference it."
      saveItem={(id, input) =>
        id
          ? testMaterialsService.update(id, input)
          : testMaterialsService.create({ ...input, is_standard: input.is_standard ?? true })
      }
      deleteItem={(id) => testMaterialsService.remove(id)}
    />
  );
}
