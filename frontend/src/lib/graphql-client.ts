import { ApolloClient, InMemoryCache, HttpLink, ApolloLink, from } from '@apollo/client';
import { ErrorLink } from '@apollo/client/link/error';
import type { GraphQLError } from "graphql";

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

// Error handling middleware
type ErrorPayload = {
  graphQLErrors?: ReadonlyArray<GraphQLError>;
  networkError?: unknown;
};

const errorLink = new ErrorLink(({ graphQLErrors, networkError }: ErrorPayload) => {
  if (graphQLErrors) {
    graphQLErrors.forEach(({ message, extensions }) => {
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
  }

  if (networkError) {
    console.error(`[Network error]:`, networkError);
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
