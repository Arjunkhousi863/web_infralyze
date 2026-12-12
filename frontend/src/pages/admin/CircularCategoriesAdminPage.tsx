import { CircularLookupAdmin } from '@/pages/admin/circular-lookup-admin';
import { queryKeys, useAdminCircularCategories } from '@/hooks/queries';
import { circularCategoriesService } from '@/services/circular-lookups.service';

export function CircularCategoriesAdminPage() {
  const query = useAdminCircularCategories();
  return (
    <CircularLookupAdmin
      title="Circular categories"
      noun="category"
      recordLabel="Circular category"
      queryKey={queryKeys.adminCircularCategories}
      query={query}
      saveItem={(id, input) =>
        id ? circularCategoriesService.update(id, input) : circularCategoriesService.create(input)
      }
      deleteItem={(id) => circularCategoriesService.remove(id)}
    />
  );
}
