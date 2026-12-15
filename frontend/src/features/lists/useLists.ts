import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchUserLists,
  fetchListDetails,
  createList,
  renameList,
  deleteList,
  addEntityToList,
  removeEntityFromList,
} from "./api";

// --- Queries ---

export function useUserLists(enabled = true) {
  return useQuery({
    queryKey: ["lists"],
    queryFn: fetchUserLists,
    enabled,
  });
}

export function useListDetails(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["listDetails", id],
    queryFn: () => fetchListDetails(id as string),
    enabled: Boolean(id) && enabled,
  });
}

// --- Mutations ---

export function useCreateList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      name,
      provider,
      type,
    }: {
      name: string;
      provider: string;
      type: string;
    }) => createList(name, provider, type),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lists"] });
    },
  });
}

export function useRenameList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      name,
      provider,
      type,
    }: {
      id: number;
      name: string;
      provider: string;
      type: string;
    }) => renameList(id, name, provider, type),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["lists"] });
      qc.invalidateQueries({ queryKey: ["listDetails", String(variables.id)] });
    },
  });
}

export function useDeleteList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteList(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ["lists"] });
      // Remove instead of invalidating so deleted list details don't trigger a 404 refetch
      qc.removeQueries({ queryKey: ["listDetails", String(id)] });
    },
  });
}

export function useAddEntityToList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ listId, entityId }: { listId: number; entityId: string }) =>
      addEntityToList(listId, entityId),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: ["listDetails", String(variables.listId)],
      });
    },
  });
}

export function useRemoveEntityFromList(listId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entityId: string) =>
      removeEntityFromList(listId as string, entityId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listDetails", listId] });
    },
  });
}
