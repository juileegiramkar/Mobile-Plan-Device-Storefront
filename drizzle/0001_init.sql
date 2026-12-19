CREATE TYPE "public"."device_form" AS ENUM('bar', 'notch', 'fold', 'flip');--> statement-breakpoint
CREATE TYPE "public"."device_os" AS ENUM('android', 'ios');--> statement-breakpoint
CREATE TYPE "public"."payment_option" AS ENUM('full', 'monthly');--> statement-breakpoint
CREATE TYPE "public"."promotion_type" AS ENUM('bundle', 'limited_time', 'byop', 'multi_line', 'activation');--> statement-breakpoint
CREATE TABLE "brands" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "brands_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "cart_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"cart_id" uuid NOT NULL,
	"variant_id" integer,
	"color" text,
	"payment" "payment_option" DEFAULT 'monthly' NOT NULL,
	"plan_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "line_not_empty" CHECK ("cart_lines"."variant_id" is not null or "cart_lines"."plan_id" is not null)
);
--> statement-breakpoint
CREATE TABLE "carts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "device_variants" (
	"id" serial PRIMARY KEY NOT NULL,
	"device_id" integer NOT NULL,
	"storage_gb" integer NOT NULL,
	"ram_gb" real NOT NULL,
	"price_cents" integer NOT NULL,
	"sku" text NOT NULL,
	CONSTRAINT "device_variants_sku_unique" UNIQUE("sku")
);
--> statement-breakpoint
CREATE TABLE "devices" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"brand_id" integer NOT NULL,
	"name" text NOT NULL,
	"model" text NOT NULL,
	"release_year" integer NOT NULL,
	"release_date" text,
	"os" "device_os" NOT NULL,
	"os_version" text NOT NULL,
	"form" "device_form" NOT NULL,
	"display_inches" real NOT NULL,
	"resolution" text,
	"chipset" text,
	"ram_gb" real NOT NULL,
	"max_ram_gb" real NOT NULL,
	"battery_mah" integer NOT NULL,
	"main_camera_mp" real,
	"selfie_camera_mp" real,
	"weight_grams" real,
	"has_5g" boolean NOT NULL,
	"has_nfc" boolean NOT NULL,
	"has_wireless_charging" boolean NOT NULL,
	"has_headphone_jack" boolean NOT NULL,
	"base_price_cents" integer NOT NULL,
	"colors" jsonb NOT NULL,
	"specs" jsonb NOT NULL,
	"popularity" integer DEFAULT 0 NOT NULL,
	"source_id" text NOT NULL,
	CONSTRAINT "devices_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "experiment_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"experiment_key" text NOT NULL,
	"variant" text NOT NULL,
	"visitor_id" text NOT NULL,
	"event" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feature_flags" (
	"key" text PRIMARY KEY NOT NULL,
	"description" text NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"rollout_percent" integer DEFAULT 100 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rollout_range" CHECK ("feature_flags"."rollout_percent" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"full_name" text NOT NULL,
	"shipping_address" jsonb NOT NULL,
	"summary" jsonb NOT NULL,
	"due_today_cents" integer NOT NULL,
	"monthly_cents" integer NOT NULL,
	"savings_cents" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tagline" text NOT NULL,
	"monthly_price_cents" integer NOT NULL,
	"high_speed_data_gb" integer,
	"premium_data_gb" integer,
	"hotspot_gb" integer NOT NULL,
	"video_quality" text NOT NULL,
	"has_5g" boolean NOT NULL,
	"international_texting" boolean NOT NULL,
	"international_data_countries" integer NOT NULL,
	"perks" jsonb NOT NULL,
	"is_unlimited" boolean NOT NULL,
	"is_popular" boolean DEFAULT false NOT NULL,
	"sort_order" integer NOT NULL,
	CONSTRAINT "plans_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "promotions" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"type" "promotion_type" NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"badge" text NOT NULL,
	"terms" text NOT NULL,
	"conditions" jsonb NOT NULL,
	"reward" jsonb NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"flag_key" text,
	"priority" integer DEFAULT 0 NOT NULL,
	"stackable" boolean DEFAULT false NOT NULL,
	"show_in_banner" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "promotions_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "cart_lines" ADD CONSTRAINT "cart_lines_cart_id_carts_id_fk" FOREIGN KEY ("cart_id") REFERENCES "public"."carts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cart_lines" ADD CONSTRAINT "cart_lines_variant_id_device_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."device_variants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cart_lines" ADD CONSTRAINT "cart_lines_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "device_variants" ADD CONSTRAINT "device_variants_device_id_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "public"."devices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_flag_key_feature_flags_key_fk" FOREIGN KEY ("flag_key") REFERENCES "public"."feature_flags"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cart_lines_cart_idx" ON "cart_lines" USING btree ("cart_id");--> statement-breakpoint
CREATE INDEX "variants_device_idx" ON "device_variants" USING btree ("device_id");--> statement-breakpoint
CREATE INDEX "variants_storage_idx" ON "device_variants" USING btree ("storage_gb");--> statement-breakpoint
CREATE INDEX "devices_brand_idx" ON "devices" USING btree ("brand_id");--> statement-breakpoint
CREATE INDEX "devices_price_idx" ON "devices" USING btree ("base_price_cents");--> statement-breakpoint
CREATE INDEX "devices_release_idx" ON "devices" USING btree ("release_year");--> statement-breakpoint
CREATE INDEX "devices_popularity_idx" ON "devices" USING btree ("popularity");--> statement-breakpoint
CREATE INDEX "devices_name_trgm_idx" ON "devices" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "experiment_events_unique" ON "experiment_events" USING btree ("experiment_key","visitor_id","event");--> statement-breakpoint
CREATE INDEX "experiment_events_variant_idx" ON "experiment_events" USING btree ("experiment_key","variant","event");