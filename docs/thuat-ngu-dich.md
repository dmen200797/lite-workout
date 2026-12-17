# Thuật ngữ dịch hướng dẫn free-exercise-db

Dùng khi dịch phần `instructions` của free-exercise-db (commit `1970b4a`) sang `src/db/freeExerciseVi.json`. Phạm vi: 764 bài không phải `stretching`, 3437 bước, khoảng 96 nghìn chữ.

## Quy tắc chung

- Câu mệnh lệnh ngắn, bỏ đại từ khi được; cần thì xưng "bạn". Không dùng "các bạn", "hãy" chỉ khi câu cần nhấn.
- Số bước đúng bằng bản gốc; một bước gốc có nhiều câu thì bản dịch cũng gồm các câu đó trong cùng một bước. Không thêm, không bớt ý.
- Giữ tiếng Anh: tên bài, tên dụng cụ (barbell, dumbbell, kettlebell, cable, EZ bar, Smith machine, trap bar, medicine ball, foam roller...), "set".
- "Note:", "Tip:", "Caution:", "Variation(s):" dịch thành "Lưu ý:", "Mẹo:", "Cẩn thận:", "Biến thể:".
- Số độ viết "90 độ"; số lần viết bằng chữ số.

## Tên cơ (theo nhãn trong `src/db/catalog.ts`, viết thường giữa câu)

| Tiếng Anh | Dịch |
|---|---|
| chest, pecs, pectorals | ngực |
| lats, latissimus dorsi | lưng xô |
| back muscles | cơ lưng |
| middle back, rhomboids | lưng giữa (nhãn app gộp vào Lưng xô; trong câu giữ "lưng giữa" cho đúng vị trí) |
| lower back | lưng dưới |
| traps, trapezius | cầu vai |
| shoulders, deltoids, delts | vai (front/rear delts: vai trước, vai sau) |
| biceps | tay trước |
| triceps | tay sau |
| forearms | cẳng tay |
| abs, abdominals, core | bụng (core: cơ lõi) |
| obliques | cơ liên sườn |
| quadriceps, quads | đùi trước |
| hamstrings | đùi sau |
| glutes, gluteus | mông |
| adductors | đùi trong |
| abductors | đùi ngoài |
| calves, calf muscles | bắp chân |
| neck | cổ (không có trong nhãn app) |
| hip flexors | cơ gập hông |

## Bộ phận cơ thể, tư thế

| Tiếng Anh | Dịch |
|---|---|
| upper arm(s) | cánh tay trên |
| upper leg, thigh(s) | đùi |
| lower leg, shin | cẳng chân |
| torso, upper body | thân trên |
| hips | hông |
| heel(s) / toes / balls of the feet | gót chân / mũi chân / phần trước bàn chân |
| palms | lòng bàn tay |
| wrists / elbows / knees | cổ tay / khuỷu tay / đầu gối |
| shoulder blades, scapula | xương bả vai |
| stance (shoulder width stance) | thế đứng (đứng rộng bằng vai) |
| shoulder width apart | rộng bằng vai |
| slight bend in the elbows/knees | hơi chùng khuỷu tay/gối |
| neutral spine, straight back | lưng thẳng |
| arch (in the lower back) | võng lưng dưới |
| lockout, lock your arms | duỗi thẳng hết tay |
| perpendicular / parallel to the floor | vuông góc / song song với sàn |
| palms facing forward / each other / up / down | lòng bàn tay hướng ra trước / vào nhau / lên / xuống |
| overhand (pronated) grip | cách cầm úp tay |
| underhand (supinated) grip | cách cầm ngửa tay |
| neutral grip, hammer grip | cách cầm trung tính |
| close / medium / wide grip | cách cầm hẹp / vừa / rộng |
| alternating grip | cách cầm so le |

## Dụng cụ, chỗ tập

| Tiếng Anh | Dịch |
|---|---|
| bar | đòn (pull-up bar, chin-up bar: xà) |
| weight(s) | tạ |
| plates | đĩa tạ |
| collars / clips | khóa đòn |
| rack, squat rack, power rack | giá đỡ (power rack: khung tạ) |
| safety pins, safety bars | thanh chắn an toàn |
| flat / incline / decline bench | ghế phẳng / ghế dốc lên / ghế dốc xuống |
| preacher bench | ghế preacher |
| machine | máy |
| handles / pulley / stirrup | tay cầm / ròng rọc / tay cầm chữ D |
| rope attachment | tay cầm dây thừng |
| seat / pad / platform | ghế ngồi / đệm / bục |
| box | bục (box jump giữ tên bài) |
| bands | dây kháng lực |
| exercise ball, stability ball | bóng tập |
| floor / ground | sàn |
| spotter | người hỗ trợ |

## Động tác, nhịp

| Tiếng Anh | Dịch |
|---|---|
| rep(s), repetitions | lần |
| set(s) | set |
| starting position | tư thế bắt đầu |
| This will be your starting position. | Đây là tư thế bắt đầu. |
| contracted position | tư thế co cơ (tột đỉnh) |
| full range of motion | hết biên độ |
| Repeat for the recommended amount of repetitions. | Lặp lại đủ số lần đề ra. |
| prescribed amount / desired number | số lần đề ra / số lần mong muốn |
| inhale / breathe in | hít vào |
| exhale / breathe out | thở ra |
| as you breathe out, push... | vừa thở ra vừa đẩy... |
| lower / raise / lift | hạ / nâng / nhấc |
| curl | cuộn |
| extend / flex | duỗi / gập |
| squeeze | siết |
| hold for a second | giữ một giây |
| pause | dừng |
| unrack / rack the bar | nhấc đòn khỏi giá / đặt đòn lại giá |
| load the bar | lắp đĩa vào đòn |
| explode, explosively | bật mạnh |
| momentum, swing | đà, lấy đà |
| stationary | cố định |
| brace your core | siết bụng |
| switch sides / alternate | đổi bên / luân phiên |

## Câu dịch mẫu

1. *Lie down on a flat bench with a dumbbell in each hand resting on top of your thighs. The palms of your hands will be facing each other.*
   → Nằm trên ghế phẳng, mỗi tay cầm một dumbbell đặt trên đùi. Lòng bàn tay hướng vào nhau.
2. *Step away from the rack and position your legs using a shoulder width medium stance with the toes slightly pointed out. Keep your head up at all times and also maintain a straight back. This will be your starting position.*
   → Lùi ra khỏi giá đỡ, đứng rộng bằng vai, mũi chân hơi xoay ra ngoài. Luôn ngẩng đầu và giữ lưng thẳng. Đây là tư thế bắt đầu.
3. *Then, as you breathe out, use your chest to push the dumbbells up. Lock your arms at the top of the lift and squeeze your chest, hold for a second and then begin coming down slowly. Tip: Ideally, lowering the weight should take about twice as long as raising it.*
   → Vừa thở ra vừa dùng ngực đẩy dumbbell lên. Duỗi thẳng tay ở điểm cao nhất, siết ngực, giữ một giây rồi hạ chậm xuống. Mẹo: thời gian hạ tạ nên gấp đôi thời gian nâng.
4. *Pull your torso up until the bar touches your upper chest by drawing the shoulders and the upper arms down and back. Exhale as you perform this portion of the movement.*
   → Kéo vai và cánh tay trên xuống và ra sau để kéo người lên tới khi xà chạm ngực trên. Thở ra trong lúc kéo lên.
5. *Repeat for the recommended amount of repetitions.*
   → Lặp lại đủ số lần đề ra.

## Đã chốt (duyệt 2026-12-17)

- **cable**: giữ "cable" (cable machine: máy cable), dù nhãn dụng cụ trong app là "Cáp".
- **bench**: dịch "ghế" (ghế phẳng, ghế dốc lên/xuống).
- **bar**: dịch "đòn", riêng xà đơn là "xà".
- **middle back**: trong hướng dẫn viết "lưng giữa".
- **curl**: dịch "cuộn".
- **neck**: "cổ".
