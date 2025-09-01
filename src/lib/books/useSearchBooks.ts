import { useQuery } from "@tanstack/react-query";
import { searchBooks, Book } from "./api";

export function useSearchBooks(query: string) {
  return useQuery<Book[], Error>({
    queryKey: ["books", query],
    queryFn: () => searchBooks(query),
    enabled: !!query, // solo busca si hay texto
  });
}
