// Danh sách đã duyệt ở docs/v0.13-ghep-bai.md (chốt 2026-12-20).

// Bài có sẵn ghép với bài free-exercise-db: id bài có sẵn → mã bài gốc. Bài gốc ở đây không nhập thành bài riêng.
export const mergedBuiltins: Record<string, string> = {
  'ff6457cf-e77c-4285-ae68-e709eaab277a': 'Barbell_Bench_Press_-_Medium_Grip', // Bench Press (barbell)
  'd3408555-ba71-497a-aa6b-f38bd3cac99b': 'Barbell_Incline_Bench_Press_-_Medium_Grip', // Incline Bench Press (barbell)
  '8b4c4ac6-63d3-4bc2-acad-cb53c9451be9': 'Decline_Barbell_Bench_Press', // Decline Bench Press (barbell)
  'acc282c4-80a4-4e61-8de5-38b11c188a81': 'Dumbbell_Bench_Press', // Bench Press (dumbbell)
  '2b31f0ad-3af0-498f-a51b-5a8547007740': 'Incline_Dumbbell_Press', // Incline Bench Press (dumbbell)
  '67490795-d705-4bf1-a6c5-21320e56b840': 'Decline_Dumbbell_Bench_Press', // Decline Bench Press (dumbbell)
  '25c2c84d-c42f-438e-842a-207bc35c2d82': 'Smith_Machine_Bench_Press', // Bench Press (smith)
  '5b8933ad-cb6e-4917-ac4c-4ad8fe4c9380': 'Smith_Machine_Incline_Bench_Press', // Incline Bench Press (smith)
  '48dd2fe6-3810-4f0f-85e6-841f640bcf7e': 'Dumbbell_Flyes', // Chest Fly (dumbbell)
  'd948316b-d1f3-43b2-8c9b-120fc7fc4faa': 'Incline_Dumbbell_Flyes', // Incline Chest Fly (dumbbell)
  '9b3f7270-db9a-452c-91ff-684af35860a0': 'Butterfly', // Chest Fly (machine)
  '7e001dd6-d109-40ec-806d-9ceb5fa5c9f1': 'Cable_Crossover', // Cable Crossover (cable)
  '30bfcebf-1f1c-467f-b10a-b10672e02ff0': 'Machine_Bench_Press', // Chest Press (machine)
  'fdbb9fa0-7682-44f1-b92f-23739bed6168': 'Pushups', // Push Up (none)
  '9bda8cf7-3245-491e-a05b-7a221e8be943': 'Dips_-_Chest_Version', // Chest Dip (none)
  '7319cc89-92ef-4738-8a62-e639393ca855': 'Bent-Arm_Dumbbell_Pullover', // Pullover (dumbbell)
  '154425aa-4d5b-45e9-b404-23ed728a8ec9': 'Barbell_Deadlift', // Deadlift (barbell)
  'd11f1dd5-e2e1-47a5-aad4-06e786e931c9': 'Trap_Bar_Deadlift', // Deadlift (trapBar)
  '59f3a673-3045-4b30-928f-e3fff0cc5f7d': 'Sumo_Deadlift', // Sumo Deadlift (barbell)
  'fae862bb-864b-43ae-b318-42884730e38a': 'Rack_Pulls', // Rack Pull (barbell)
  'f2305102-81c8-467b-82d3-9ab9f1874af0': 'Pullups', // Pull Up (none)
  '45de3fa1-989e-472f-be18-b3bd810594f0': 'Chin-Up', // Chin Up (none)
  '17268d16-16bf-4b8e-ae38-b2424900cee1': 'Wide-Grip_Lat_Pulldown', // Lat Pulldown (cable)
  '0e129340-1682-4d81-b48c-9a52fa029d6e': 'Close-Grip_Front_Lat_Pulldown', // Close Grip Lat Pulldown (cable)
  '91e341f0-7ebf-4fc4-86a5-5117b5226377': 'Straight-Arm_Pulldown', // Straight Arm Pulldown (cable)
  '9da2bda5-2f24-4e08-97a2-42c682db5662': 'Bent_Over_Barbell_Row', // Bent Over Row (barbell)
  'f612dff8-94ad-48bf-9f8b-bfa0f9f86cb2': 'Bent_Over_Two-Dumbbell_Row', // Bent Over Row (dumbbell)
  '325f2514-644c-4c84-9ac0-a1c9146dd0d4': 'One-Arm_Dumbbell_Row', // One Arm Row (dumbbell)
  '48f7da49-d2f1-4222-8220-2babf00a8ba4': 'Lying_T-Bar_Row', // T-Bar Row (machine)
  '86ed3466-339a-4b9c-a70a-6e5910839bed': 'Seated_Cable_Rows', // Seated Row (cable)
  '5deaf601-b0ce-41e4-ba39-24d9a45f8c6b': 'Leverage_Iso_Row', // Seated Row (machine)
  'd1b42542-cd69-4c9b-a879-36526e9ebdb0': 'Dumbbell_Incline_Row', // Chest Supported Row (dumbbell)
  'e5f6cc39-f02c-401b-8283-1dd972daf29e': 'Inverted_Row', // Inverted Row (none)
  'afd92b91-2b4f-4523-b856-6b629d73ebff': 'Hyperextensions_Back_Extensions', // Back Extension (none)
  'be29d3f8-73cd-4040-aa91-416cf876a560': 'Good_Morning', // Good Morning (barbell)
  'a8a3aab4-259b-4b8b-ad50-658b5448dcdb': 'Barbell_Shrug', // Shrug (barbell)
  '611481e4-fc1a-448b-8d20-4ee142226ff0': 'Dumbbell_Shrug', // Shrug (dumbbell)
  'b94db91e-0d54-47f6-a943-69ae8d036f40': 'Standing_Military_Press', // Overhead Press (barbell)
  '16655c6e-1313-4db8-958e-b351abf72543': 'Dumbbell_Shoulder_Press', // Seated Shoulder Press (dumbbell)
  '23c494bb-ef82-499c-aaf4-967d16af68b6': 'Machine_Shoulder_Military_Press', // Shoulder Press (machine)
  'be570d43-4847-40c9-8077-c4fb8f346e36': 'Smith_Machine_Overhead_Shoulder_Press', // Overhead Press (smith)
  '2366303f-1003-4425-891c-3b5b8586c5d5': 'Arnold_Dumbbell_Press', // Arnold Press (dumbbell)
  'ff3a7c0b-42b1-412a-a13c-d64f2406a86d': 'Push_Press', // Push Press (barbell)
  '540eb1b7-159c-4198-bb70-1e7292ffb776': 'Side_Lateral_Raise', // Lateral Raise (dumbbell)
  'a02ff19d-95f3-4d49-9372-68e0704ee08d': 'Cable_Seated_Lateral_Raise', // Lateral Raise (cable)
  '888a6cdb-6bcb-4fd4-b98e-35d385a504da': 'Front_Dumbbell_Raise', // Front Raise (dumbbell)
  '11d423ca-cf53-44c6-b7e3-b4d0349694cd': 'Front_Plate_Raise', // Front Raise (plate)
  'f05def55-a904-42c9-9201-71636cc92066': 'Reverse_Flyes', // Reverse Fly (dumbbell)
  'bd6bb9b5-aff0-4ab2-87ec-459a7a7d4507': 'Reverse_Machine_Flyes', // Reverse Fly (machine)
  '9c5da25f-4216-42a0-bb2d-de2da05a1d1a': 'Face_Pull', // Face Pull (cable)
  '1f31ea68-f5a3-434d-b0bb-ef92529b58c6': 'Upright_Barbell_Row', // Upright Row (barbell)
  '41ef7b7a-9b45-47d7-8e08-da051a8455cc': 'Band_Pull_Apart', // Band Pull Apart (band)
  'e3408ffd-ad7c-429d-92b4-6d511f89df89': 'Barbell_Curl', // Bicep Curl (barbell)
  '284a0101-7c3f-49bd-8970-66dc8a7c2b9f': 'EZ-Bar_Curl', // Bicep Curl (ezBar)
  '94e536a3-99bc-4a5f-8f0d-b38eff779ce0': 'Dumbbell_Bicep_Curl', // Bicep Curl (dumbbell)
  'b95903f2-2bce-4734-b901-aed4b08956c5': 'Standing_Biceps_Cable_Curl', // Bicep Curl (cable)
  '17cf3e84-b2ee-4f6a-8ac6-aeaab3d46af6': 'Hammer_Curls', // Hammer Curl (dumbbell)
  'e1033403-8181-4511-bb4c-20b2be93f5f9': 'Incline_Dumbbell_Curl', // Incline Curl (dumbbell)
  '0ee4ab52-4a92-4d49-907d-2c62a73e8f70': 'Preacher_Curl', // Preacher Curl (ezBar)
  'ef86ad82-7356-4d6e-9e36-9a9072a0dc6a': 'Machine_Preacher_Curls', // Preacher Curl (machine)
  'e4bdcd82-da73-4118-8e41-e0465df68ea2': 'Concentration_Curls', // Concentration Curl (dumbbell)
  '7b86f392-214f-4d0c-ad38-dffb45118d2a': 'Reverse_Barbell_Curl', // Reverse Curl (ezBar)
  'b5500f66-7d28-4a94-bfe3-b21912d3f6a1': 'Seated_Palm-Up_Barbell_Wrist_Curl', // Wrist Curl (barbell)
  'ee785edf-68e9-4bf7-8b9c-91f7ec6bf024': 'Seated_Dumbbell_Palms-Down_Wrist_Curl', // Reverse Wrist Curl (dumbbell)
  'f7dbee6f-a980-4800-aead-adf01a5b4644': 'Triceps_Pushdown', // Triceps Pushdown (cable)
  '1959a4da-2d09-458f-9c8d-3a6d3e7ed617': 'Triceps_Pushdown_-_Rope_Attachment', // Triceps Rope Pushdown (cable)
  '41dec1a5-f699-44d8-9137-7ee6953c2934': 'Cable_Rope_Overhead_Triceps_Extension', // Overhead Triceps Extension (cable)
  '65d4da56-07ff-41d6-8455-8e1b7de81aad': 'Standing_Dumbbell_Triceps_Extension', // Overhead Triceps Extension (dumbbell)
  '3b88377d-1768-41c2-88df-78054f01f624': 'EZ-Bar_Skullcrusher', // Skull Crusher (ezBar)
  '20a01b3c-dcb4-4849-99df-10d812e83d5a': 'Close-Grip_Barbell_Bench_Press', // Close Grip Bench Press (barbell)
  '25ce796f-0eee-40f3-a6ad-3da261e73123': 'Dips_-_Triceps_Version', // Triceps Dip (none)
  '9c9aa9c7-dbd7-48c8-b519-73578d049ffc': 'Bench_Dips', // Bench Dip (none)
  '8b66eb4e-6c35-4439-819e-dac879a1ae23': 'Tricep_Dumbbell_Kickback', // Triceps Kickback (dumbbell)
  '3be91cbb-b1a0-47da-b9d5-ab284e48781c': 'Barbell_Squat', // Squat (barbell)
  '9ececa8a-7a56-437a-80c5-8f88c8505f53': 'Front_Barbell_Squat', // Front Squat (barbell)
  '7f115dc6-ab1d-4b4d-8e90-13cc2700ecd0': 'Smith_Machine_Squat', // Squat (smith)
  '7f2bb47d-3fba-42c4-a277-a100ae82b63d': 'Goblet_Squat', // Goblet Squat (kettlebell)
  '6811cb06-508d-45d1-8332-da120c7dbb4f': 'Hack_Squat', // Hack Squat (machine)
  'ff5fcc5c-af0f-4560-95ef-02c1aab53cc3': 'Leg_Press', // Leg Press (machine)
  'f0a04e97-091c-4c52-9d92-8ebc316d002d': 'Leg_Extensions', // Leg Extension (machine)
  '82a3e9e2-a68b-4d2f-be6f-cd46b5d3b998': 'Split_Squat_with_Dumbbells', // Bulgarian Split Squat (dumbbell)
  'df1bf653-0d8b-4c53-beab-d021d5b77095': 'Dumbbell_Lunges', // Lunge (dumbbell)
  '58fcc7ca-dc3e-4359-8d7a-79a71d94abf7': 'Barbell_Lunge', // Lunge (barbell)
  'ec16e24c-eb58-472a-8e1c-b0f29f882500': 'Dumbbell_Step_Ups', // Step Up (dumbbell)
  '0df119df-c3d6-4136-ad56-eb077d2b343f': 'Bodyweight_Squat', // Bodyweight Squat (none)
  '8c6a8a7d-a3f2-43f3-86bb-91808555d561': 'Romanian_Deadlift', // Romanian Deadlift (barbell)
  '0cc443f7-aa95-4e54-9160-a42be9b693cd': 'Stiff-Legged_Dumbbell_Deadlift', // Romanian Deadlift (dumbbell)
  'e41d83fa-123a-4fb2-b025-8a9e47af9639': 'Lying_Leg_Curls', // Lying Leg Curl (machine)
  '9c4f957f-4e8f-4998-9c31-b88c71d39471': 'Seated_Leg_Curl', // Seated Leg Curl (machine)
  'd2f871bb-c636-493a-8d97-9ea8ef7f67fd': 'Natural_Glute_Ham_Raise', // Nordic Curl (none)
  'b95f34e6-08fd-4cee-9ccc-52530a20448d': 'Barbell_Hip_Thrust', // Hip Thrust (barbell)
  '45b9cb55-062b-4651-964b-7211a4580851': 'Butt_Lift_Bridge', // Glute Bridge (none)
  '30d8e86f-1ce6-4309-a736-de91e702f260': 'One-Legged_Cable_Kickback', // Glute Kickback (cable)
  '7612e6ee-9151-4e42-b156-3c175f1f5300': 'Thigh_Adductor', // Hip Adduction (machine)
  'c383ce56-4795-4d4f-871b-a9df764d5f68': 'Thigh_Abductor', // Hip Abduction (machine)
  '8fc20d20-8342-462e-aa22-1cc187843274': 'Standing_Calf_Raises', // Standing Calf Raise (machine)
  'b497412f-f7ed-4e09-9a12-73e663b77fda': 'Seated_Calf_Raise', // Seated Calf Raise (machine)
  '12a369ae-55a3-47ca-973d-5194c4df7b2e': 'Smith_Machine_Calf_Raise', // Standing Calf Raise (smith)
  '07789800-3121-4f3e-9751-0403cccb55a5': 'Calf_Press', // Calf Press (machine)
  'ba555e0a-b179-4842-b947-11c47e64ad70': 'Crunches', // Crunch (none)
  '6d31f8da-5307-494d-8e29-26313f0d5fae': 'Dead_Bug', // Dead Bug (none)
  'f4e58ebc-b887-4bb6-904a-49371cfd904f': 'Cable_Crunch', // Cable Crunch (cable)
  '62a56c9c-9e8a-43f5-b612-6353061917e5': 'Sit-Up', // Sit Up (none)
  'd98b3769-f620-41b6-8c22-a63599d01cd1': 'Hanging_Leg_Raise', // Hanging Leg Raise (none)
  '45f2b9f3-9264-4db1-a877-b1fe3d153897': 'Flat_Bench_Lying_Leg_Raise', // Lying Leg Raise (none)
  '436d5e6e-0300-4689-924c-af81538cf216': 'Plate_Twist', // Russian Twist (plate)
  '74398f27-087f-4e8e-8148-79a1ca185b8a': 'Ab_Roller', // Ab Wheel Rollout (other)
  '15e10045-9b75-46d4-8233-90d7006214ba': 'Plank', // Plank (none)
  'cb12eca6-605e-4ae1-b225-bc604b71f373': 'Side_Bridge', // Side Plank (none)
  'c55d9be6-f25e-40f2-a626-604b6a747916': 'Farmers_Walk', // Farmer's Walk (dumbbell)
  '4acd54ac-9810-4ce7-abe3-e33ce64af50c': 'Clean_and_Press', // Clean and Press (barbell)
  'f4fab7aa-4a11-43ee-9dc7-18351cbf5cc6': 'Kettlebell_Turkish_Get-Up_Lunge_style', // Turkish Get Up (kettlebell)
  'b166c1f2-d6b0-433c-bc04-f3a87b4bb48b': 'Burpees', // Burpee (none)
  '974318a5-e218-4726-9590-1807b1cb48d4': 'Running_Treadmill', // Treadmill Running (machine)
  '2cccdecb-f649-41f4-be98-1d305c508dac': 'Trail_Running_Walking', // Running (none)
  '1b4e22ad-8bdf-49b3-b7f7-4879b597a6e3': 'Bicycling_Stationary', // Cycling (machine)
  '6c8003bc-1ad6-4b2f-9d43-512eed34f662': 'Elliptical_Trainer', // Elliptical (machine)
  '58fb1258-e92e-47eb-8718-e34a8991e3bf': 'Rowing_Stationary', // Rowing Machine (machine)
  '5c859f1e-cde4-4675-a688-7420101a0865': 'Stairmaster', // Stair Climber (machine)
  '6037d097-6137-4812-8199-8897244e7009': 'Rope_Jumping', // Jump Rope (other)
};

// Bài nhập sửa tay loại bài (theo mã bài gốc), thay cho quy tắc chung.
export const durationOverrides = [
  'Isometric_Neck_Exercise_-_Front_And_Back',
  'Isometric_Neck_Exercise_-_Sides',
  'Isometric_Chest_Squeezes',
  'Plate_Pinch',
  'Battling_Ropes',
  'Balance_Board',
  'Yoke_Walk',
  'Rickshaw_Carry',
  'Backward_Drag',
  'Bear_Crawl_Sled_Drags',
  'Sled_Drag_-_Harness',
  'Sled_Push',
  'Sled_Overhead_Backward_Walk',
];

export const bodyweightOverrides = [
  'Band_Assisted_Pull-Up',
  'Bodyweight_Mid_Row',
  'Gironda_Sternum_Chins',
  'Mixed_Grip_Chin',
  'Side_To_Side_Chins',
  'One_Arm_Chin-Up',
  'Kipping_Muscle_Up',
  'Muscle_Up',
  'Parallel_Bar_Dip',
  'Ring_Dips',
  'Rocky_Pull-Ups_Pulldowns',
  'Rope_Climb',
  'Inverted_Row_with_Straps',
  'Knee_Hip_Raise_On_Parallel_Bars',
  'London_Bridges',
  'Suspended_Fallout',
  'Suspended_Push-Up',
  'Suspended_Reverse_Crunch',
  'Suspended_Row',
  'Suspended_Split_Squat',
  'Single-Leg_High_Box_Squat',
  'Platform_Hamstring_Slides',
  'Exercise_Ball_Crunch',
  'Exercise_Ball_Pull-In',
  'Push-Ups_With_Feet_On_An_Exercise_Ball',
  'Physioball_Hip_Bridge',
  'Ball_Leg_Curl',
  'Downward_Facing_Balance',
  'Donkey_Calf_Raises',
];
