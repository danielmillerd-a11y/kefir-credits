CREATE TYPE "public"."batch_status" AS ENUM('fermenting', 'ready', 'gone');--> statement-breakpoint
CREATE TYPE "public"."entry_status" AS ENUM('pending', 'approved', 'declined');--> statement-breakpoint
CREATE TYPE "public"."kind" AS ENUM('give', 'take');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('admin', 'member');--> statement-breakpoint
CREATE TABLE "batches" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"flavour" text NOT NULL,
	"brew_date" date NOT NULL,
	"volume_litres" numeric(6, 2) NOT NULL,
	"litres_available" numeric(6, 2) NOT NULL,
	"status" "batch_status" DEFAULT 'fermenting' NOT NULL,
	"ready_at" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"member_id" integer NOT NULL,
	"kind" "kind" NOT NULL,
	"guide_item_id" integer,
	"description" text NOT NULL,
	"quantity" numeric(8, 2) DEFAULT 1 NOT NULL,
	"credits" integer NOT NULL,
	"batch_id" integer,
	"litres" numeric(6, 2),
	"date" date NOT NULL,
	"notes" text,
	"photo" text,
	"status" "entry_status" DEFAULT 'pending' NOT NULL,
	"created_by_id" integer NOT NULL,
	"reviewed_by_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guide_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" "kind" NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '🍏' NOT NULL,
	"unit" text NOT NULL,
	"credits_per_unit" integer NOT NULL,
	"volume_ml" integer,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"pin_hash" text NOT NULL,
	"role" "role" DEFAULT 'member' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "members_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_member_id_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_guide_item_id_guide_items_id_fk" FOREIGN KEY ("guide_item_id") REFERENCES "public"."guide_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_created_by_id_members_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_reviewed_by_id_members_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entries_member_idx" ON "entries" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "entries_status_idx" ON "entries" USING btree ("status");