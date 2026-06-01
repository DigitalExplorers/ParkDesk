import { ApolloClient, InMemoryCache, HttpLink, ApolloLink, Observable } from '@apollo/client';

const httpLink = new HttpLink({
  uri: import.meta.env.VITE_GRAPHQL_ENDPOINT || 'http://localhost:4000/graphql',
  credentials: 'include', // sends the httpOnly auth cookie automatically
});

// Attach tenant code header (not a secret — identifies which tenant, not who the user is)
const tenantLink = new ApolloLink((operation, forward) => {
  const tenantCode = localStorage.getItem('tenantCode') || '';
  operation.setContext({
    headers: { 'X-Tenant-Code': tenantCode },
  });
  return forward(operation);
});

// Error handling using Observable subscription — @apollo/client/link/error deprecated in v4
const errorLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    const sub = forward(operation).subscribe({
      next(result) {
        if (result.errors) {
          result.errors.forEach(({ message, extensions }) => {
            const ext = (extensions ?? {}) as { code?: string; http?: { status?: number } };
            console.error(`[GraphQL ${ext.code ?? 'UNKNOWN'}] (${ext.http?.status ?? 500}):`, message);

            if (ext.code === 'UNAUTHORIZED' || message.includes('Unauthorized')) {
              // Clear display-only localStorage data and redirect to login.
              // The httpOnly auth cookie is cleared server-side by the logout mutation.
              localStorage.removeItem('user');
              localStorage.removeItem('tenantCode');
              window.location.href = '/login';
            }
          });
        }
        observer.next(result);
      },
      error(err) {
        console.error('[Network error]:', err);
        observer.error(err);
      },
      complete() {
        observer.complete();
      },
    });
    return () => sub.unsubscribe();
  });
});

export const apolloClient = new ApolloClient({
  link: ApolloLink.from([errorLink, tenantLink, httpLink]),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          parkingSpots: { merge: false },
          reservations: { merge: false },
        },
      },
    },
  }),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'all',
    },
    query: {
      fetchPolicy: 'network-only',
      errorPolicy: 'none',
    },
    mutate: {
      errorPolicy: 'none',
    },
  },
});
