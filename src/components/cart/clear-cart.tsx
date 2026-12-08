"use client";

import { useEffect } from "react";
import { dispatch } from "./cart-store";

/** Empties the guest cart once checkout has completed. */
export function ClearCart() {
  useEffect(() => {
    dispatch({ type: "clear" });
  }, []);
  return null;
}
