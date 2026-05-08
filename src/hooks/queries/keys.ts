// Centralized query keys — keeps invalidation predictable.

export const queryKeys = {
  vendors: {
    all: ['vendors'] as const,
    list: () => [...queryKeys.vendors.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.vendors.all, 'detail', id] as const,
  },
  categories: {
    all: ['categories'] as const,
    list: () => [...queryKeys.categories.all, 'list'] as const,
  },
  products: {
    all: ['products'] as const,
    list: () => [...queryKeys.products.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.products.all, 'detail', id] as const,
  },
  news: {
    all: ['news'] as const,
    list: () => [...queryKeys.news.all, 'list'] as const,
  },
  bomItems: {
    all: ['bom_items'] as const,
    list: (userId: string | null) => [...queryKeys.bomItems.all, 'list', userId] as const,
  },
};
