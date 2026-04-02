/**
 * GraphQL Error Response Interface
 */
export interface GraphQLErrorResponse {
  message: string;
  code: string;
  status: number;
}

type GraphQLErrorLike = {
  message?: string;
  extensions?: {
    code?: string;
    http?: { status?: number };
  };
};

type ApolloErrorLike = {
  graphQLErrors?: GraphQLErrorLike[];
  networkError?: unknown;
  message?: string;
};

/**
 * Extract meaningful error information from GraphQL/Apollo errors
 */
export function extractGraphQLError(error: unknown): GraphQLErrorResponse {
  const err = (error ?? {}) as ApolloErrorLike;
  // Extract from Apollo GraphQL errors
  if (err.graphQLErrors && err.graphQLErrors.length > 0) {
    const gqlError = err.graphQLErrors[0];
    return {
      message: gqlError.message || "An unexpected error occurred",
      code: gqlError.extensions?.code || 'UNKNOWN_ERROR',
      status: gqlError.extensions?.http?.status || 500,
    };
  }
  
  // Network errors
  if (err.networkError) {
    return {
      message: 'Network error. Please check your connection.',
      code: 'NETWORK_ERROR',
      status: 0,
    };
  }
  
  // Fallback for generic errors
  return {
    message: err.message || 'An unexpected error occurred',
    code: 'UNKNOWN_ERROR',
    status: 500,
  };
}

/**
 * Get user-friendly error title based on error code
 */
export function getErrorTitle(code: string): string {
  const titles: Record<string, string> = {
    CONFLICT: 'Conflict',
    BAD_REQUEST: 'Invalid Request',
    NOT_FOUND: 'Not Found',
    UNAUTHORIZED: 'Unauthorized',
    FORBIDDEN: 'Access Denied',
    INTERNAL_SERVER_ERROR: 'Server Error',
    NETWORK_ERROR: 'Connection Error',
  };
  return titles[code] || 'Error';
}
