CREATE TABLE IF NOT EXISTS "dev_items" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(256) NOT NULL,
	"checked" boolean DEFAULT false NOT NULL,
	"recurring" boolean DEFAULT false NOT NULL,
	CONSTRAINT "dev_items_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "prod_items" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(256) NOT NULL,
	"checked" boolean DEFAULT false NOT NULL,
	"recurring" boolean DEFAULT false NOT NULL,
	CONSTRAINT "prod_items_name_unique" UNIQUE("name")
);
