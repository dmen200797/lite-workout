CREATE TABLE `workout_bests` (
	`workout_exercise_id` text NOT NULL,
	`metric` text NOT NULL,
	`workout_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`started_at` integer NOT NULL,
	`value` real NOT NULL,
	PRIMARY KEY(`workout_exercise_id`, `metric`)
);
--> statement-breakpoint
CREATE INDEX `workout_bests_workout` ON `workout_bests` (`workout_id`);--> statement-breakpoint
CREATE INDEX `workout_bests_history` ON `workout_bests` (`exercise_id`,`metric`,`started_at`,`value`);--> statement-breakpoint
CREATE INDEX `sets_workout_exercise` ON `sets` (`workout_exercise_id`);--> statement-breakpoint
CREATE INDEX `workout_exercises_workout` ON `workout_exercises` (`workout_id`);--> statement-breakpoint
CREATE INDEX `workout_exercises_exercise` ON `workout_exercises` (`exercise_id`);--> statement-breakpoint
CREATE INDEX `workouts_started_at` ON `workouts` (`started_at`);--> statement-breakpoint
CREATE TRIGGER `workout_bests_set_insert` AFTER INSERT ON `sets` BEGIN
	DELETE FROM `workout_bests` WHERE `workout_id` = (SELECT `workout_id` FROM `workout_exercises` WHERE `id` = NEW.`workout_exercise_id`);
END;--> statement-breakpoint
CREATE TRIGGER `workout_bests_set_update` AFTER UPDATE ON `sets` BEGIN
	DELETE FROM `workout_bests` WHERE `workout_id` = (SELECT `workout_id` FROM `workout_exercises` WHERE `id` = NEW.`workout_exercise_id`);
END;--> statement-breakpoint
CREATE TRIGGER `workout_bests_set_delete` AFTER DELETE ON `sets` BEGIN
	DELETE FROM `workout_bests` WHERE `workout_id` = (SELECT `workout_id` FROM `workout_exercises` WHERE `id` = OLD.`workout_exercise_id`);
END;--> statement-breakpoint
CREATE TRIGGER `workout_bests_item_update` AFTER UPDATE OF `deleted_at` ON `workout_exercises` BEGIN
	DELETE FROM `workout_bests` WHERE `workout_id` = NEW.`workout_id`;
END;--> statement-breakpoint
CREATE TRIGGER `workout_bests_workout_update` AFTER UPDATE OF `status`, `deleted_at`, `started_at` ON `workouts` BEGIN
	DELETE FROM `workout_bests` WHERE `workout_id` = NEW.`id`;
END;
