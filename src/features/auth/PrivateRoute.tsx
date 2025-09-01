// src/features/auth/PrivateRoute.tsx
import React from "react";
import { Route, Redirect, RouteProps } from "react-router-dom";
import { useAuth } from "./AuthProvider";

type PrivateRouteProps = RouteProps & {
  component: React.ComponentType<any>;
};

export default function PrivateRoute({ component: Component, ...rest }: PrivateRouteProps) {
  const { user, loading } = useAuth();

  return (
    <Route
      {...rest}
      render={(props) => {
        if (loading) return null;
        if (!user) {
          return (
            <Redirect
              to={{
                pathname: "/login",
                state: { from: props.location },
              }}
            />
          );
        }
        return <Component {...props} />;
      }}
    />
  );
}