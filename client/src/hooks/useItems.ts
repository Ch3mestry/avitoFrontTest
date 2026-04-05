import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchItems, fetchItem, updateItem } from '../api/items';
import type { ItemsQueryParams, ItemUpdatePayload } from '../types';

const PAGE_SIZE = 10;

export function useItemsList(params: ItemsQueryParams) {
  return useQuery({
    queryKey: ['items', params],
    queryFn: ({ signal }) =>
      fetchItems(
        {
          ...params,
          limit: params.limit ?? PAGE_SIZE,
        },
        signal,
      ),
    placeholderData: (prev) => prev,
  });
}

export function useItem(id: number) {
  return useQuery({
    queryKey: ['item', id],
    queryFn: ({ signal }) => fetchItem(id, signal),
    enabled: !isNaN(id),
  });
}

export function useUpdateItem(id: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ItemUpdatePayload) => updateItem(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['item', id] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
    },
  });
}
