import { createClient } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { initial, parse, type Data } from "./model";
const env = import.meta.env;
export const db =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
    : null;
type Snapshot = { payload: Data; revision: number };
export function useStore(id: string) {
  const client = useQueryClient(),
    queryKey = ["ritmo", id];
  const query = useQuery({
    networkMode: id ? "online" : "always",
    queryKey,
    refetchInterval: id ? 30000 : false,
    queryFn: async (): Promise<Snapshot> => {
      if (!id) {
        const raw = localStorage.getItem("ritmo1");
        const payload = raw ? parse(raw) : initial();
        if (!raw) localStorage.setItem("ritmo1", JSON.stringify(payload));
        return { payload, revision: 0 };
      }
      const { data, error } = await db!
        .from("ritmo")
        .select("payload,revision")
        .eq("user_id", id)
        .maybeSingle();
      if (error) throw error;
      return data
        ? {
            payload: parse(JSON.stringify(data.payload)),
            revision: data.revision,
          }
        : { payload: initial(), revision: 0 };
    },
  });
  const mutation = useMutation({
    networkMode: id ? "online" : "always",
    mutationFn: async ({ payload, revision }: Snapshot) => {
      if (!id) {
        localStorage.setItem("ritmo1", JSON.stringify(payload));
        return;
      }
      const table = db!.from("ritmo");
      const request = revision
        ? table
            .update({ payload, revision: revision + 1 })
            .eq("user_id", id)
            .eq("revision", revision)
        : table.insert({ payload, user_id: id });
      const { error } = await request.select("revision").single();
      if (error) throw error;
    },
    onMutate: () => client.cancelQueries({ queryKey }),
    onSuccess: (_, snap) =>
      client.setQueryData(queryKey, { ...snap, revision: snap.revision + 1 }),
    onSettled: () => client.invalidateQueries({ queryKey }),
  });
  return { query, mutation };
}
