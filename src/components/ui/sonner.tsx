"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="system"
      position="bottom-center"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast !bg-popover !text-popover-foreground !border-border !rounded-xl !shadow-lg",
          description: "!text-muted-foreground",
          actionButton:
            "!bg-primary !text-primary-foreground !rounded-lg !font-medium",
          cancelButton: "!bg-muted !text-muted-foreground !rounded-lg",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
