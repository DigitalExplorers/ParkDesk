import { ApolloClient, InMemoryCache, HttpLink, ApolloLink, from } from '@apollo/client';
import { ErrorLink } from '@apollo/client/link/error';
import { CombinedGraphQLErrors } from '@apollo/client/errors';

const httpLink = new HttpLink({
  uri: import.meta.env.VITE_GRAPHQL_ENDPOINT || 'http://localhost:4000/graphql',
});

// Auth middleware to add JWT token and tenant code to headers
const authLink = new ApolloLink((operation, forward) => {
  const token = localStorage.getItem('authToken');
  const tenantCode = localStorage.getItem('tenantCode') || '';

  operation.setContext({
    headers: {
      authorization: token ? `Bearer ${token}` : '',
      'X-Tenant-Code': tenantCode,
    },
  });

  return forward(operation);
});

// Error handling middleware (Apollo Client v4: the handler receives a single
// `error`; GraphQL errors are surfaced as a CombinedGraphQLErrors instance).
const errorLink = new ErrorLink(({ error }) => {
  if (CombinedGraphQLErrors.is(error)) {
    error.errors.forEach(({ message, extensions }) => {
      const ext = (extensions ?? {}) as { code?: string; http?: { status?: number } };
      const code = ext.code || 'UNKNOWN';
      const status = ext.http?.status || 500;
      console.error(`[GraphQL ${code}] (${status}):`, message);

      // Handle authentication errors
      if (ext.code === 'UNAUTHORIZED' || message.includes('Unauthorized')) {
        // Clear auth data and redirect to login
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    });
  } else {
    console.error(`[Network error]:`, error);
  }
});

// Create Apollo Client instance
export const apolloClient = new ApolloClient({
  link: from([errorLink, authLink, httpLink]),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          parkingSpots: {
            merge: false, // Don't merge, replace with new data
          },
          reservations: {
            merge: false,
          },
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
