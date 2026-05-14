import axios from 'axios';
import type {
  ItemCreatePayload,
  ItemDetail,
  ItemsQueryParams,
  ItemsResponse,
  ItemUpdatePayload,
} from '../types';

const api = axios.create({
  baseURL: '/api',
});

export async function fetchItems(
  params: ItemsQueryParams,
  signal?: AbortSignal,
): Promise<ItemsResponse> {
  const query: Record<string, string> = {};

  if (params.q) query.q = params.q;
  if (params.limit) query.limit = String(params.limit);
  if (params.skip) query.skip = String(params.skip);
  if (params.needsRevision) query.needsRevision = 'true';
  if (params.categories?.length) query.categories = params.categories.join(',');
  if (params.sortColumn) query.sortColumn = params.sortColumn;
  if (params.sortDirection) query.sortDirection = params.sortDirection;

  const { data } = await api.get<ItemsResponse>('/items', { params: query, signal });
  return data;
}

export async function fetchItem(id: number, signal?: AbortSignal): Promise<ItemDetail> {
  const { data } = await api.get<ItemDetail>(`/items/${id}`, { signal });
  return data;
}

export async function updateItem(
  id: number,
  payload: ItemUpdatePayload,
): Promise<{ success: boolean }> {
  const { data } = await api.put<{ success: boolean }>(`/items/${id}`, payload);
  return data;
}

export async function createItem(payload: ItemCreatePayload): Promise<ItemDetail> {
  const { data } = await api.post<ItemDetail>('/items', payload);
  return data;
}

export async function deleteItem(id: number): Promise<{ success: boolean }> {
  const { data } = await api.delete<{ success: boolean }>(`/items/${id}`);
  return data;
}
