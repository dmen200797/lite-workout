CREATE TABLE `measurements` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`date` text NOT NULL,
	`weight_kg` real,
	`body_fat` real,
	`waist` real,
	`chest` real,
	`arm` real,
	`thigh` real,
	`hip` real,
	`neck` real
);
--> statement-breakpoint
CREATE TABLE `progress_photos` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`measurement_id` text NOT NULL,
	`angle` text NOT NULL,
	`file_name` text NOT NULL,
	FOREIGN KEY (`measurement_id`) REFERENCES `measurements`(`id`) ON UPDATE no action ON DELETE no action
);
