import { Query } from "./query";
import { Mutation } from "./mutation";
import { DateTimeResolver } from "graphql-scalars";
// import { Subscription } from "./Subscription";

export const resolvers = {
    DateTime: DateTimeResolver,
    Query,
    Mutation,
    //   Subscription,
    // Add other resolvers as needed
};
