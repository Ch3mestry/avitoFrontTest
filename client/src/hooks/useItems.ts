import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createItem, deleteItem, fetchItem, fetchItems, updateItem } from '../api/items';
import type { ItemCreatePayload, ItemsQueryParams, ItemUpdatePayload } from '../types';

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

export function useCreateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ItemCreatePayload) => createItem(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
    },
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteItem(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.removeQueries({ queryKey: ['item', id] });
    },
  });
}
