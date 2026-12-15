# حصة

نسخة أولى (0.1) من موقع دروس للثانوية العامة. ستاتيك بالكامل: HTML + CSS + JS، بدون بناء ولا سيرفر ولا قاعدة بيانات.

## التشغيل
أي سيرفر ستاتيك. مثال:
    python3 -m http.server 8765
ثم افتح http://localhost:8765 — أو ارفع المجلد زي ما هو على GitHub Pages.

## الملفات
- index.html — الهيكل والهيدر والـ sheet
- assets/app.css — التصميم (فاتح/غامق، RTL)
- assets/data.js — كل المحتوى: الشعب، المواد، الكورسات، الدروس، العناصر
- assets/app.js — الراوتر والتقدّم والامتحانات ومشغّل يوتيوب
- sw.js + manifest.webmanifest — PWA (تثبيت + أوفلاين)
- assets/fonts — Alexandria + IBM Plex Sans Arabic (OFL)، محلية عشان الأوفلاين

## المسارات
#/  →  #/t:TRACK  →  #/s:SUBJECT  →  #/c:SUBJECT/COURSE  →  #/l:SUBJECT/COURSE/LESSON_INDEX
الامتحان: #/x:SUBJECT/COURSE/LESSON/SECTION/ITEM

## التقدّم
محفوظ في localStorage تحت المفتاح hissa.v1 (عناصر مكتملة، نتائج الامتحانات، آخر درس).

## إضافة مدرس أو كورس أو درس
كل حاجة في `assets/data.js` — ملف واحد، بدون أي تعديل على الكود:
- كورس جديد: كائن في `courses` بتاع المادة فيه `teacher` و `channel` و `lessons`.
- درس: `L('العنوان', 'وصف', [ s('الشرح', [v('عنوان الفيديو', 'YOUTUBE_ID', 'المدة')]) ])`.
- ملف من عندنا: `f('العنوان', ['سطر', 'سطر'])`. امتحان: `x('العنوان', [q('السؤال', ['أ','ب','ج','د'], 0)])`.
- مادة جديدة: ضيفها في `SUBJECTS` وفي `subjects` بتاع الشعبة.

## سياسة المحتوى
- الفيديوهات: روابط يوتيوب عامة فقط، بتتشاف من مشغل يوتيوب الرسمي. مفيش تحميل ولا إعادة نشر.
- الملخصات وأسئلة الامتحانات: مكتوبة عندنا.
- مفيش أي محتوى منقول من talep.pro أو أي منصة تانية.

## فيديو من ملفاتنا (بدل يوتيوب)
المشغّل واحد للحالتين، والفرق في بيانات الدرس بس:
- من يوتيوب: `v('العنوان', 'YOUTUBE_ID', '1:02:00', 'وصف')` — بيتشغّل بمشغل يوتيوب الرسمي، وبيبان مصدره.
- من ملف عندنا: `vf('العنوان', 'https://…/lesson-01.mp4', '1:02:00', 'وصف')` — بيتشغّل بـvideo عادي، بنفس السرعات والرجوع لنفس الثانية، ومفيش أي أثر ليوتيوب في الكارت ولا في المشغّل.
- ملفاتنا متتحطش جوه الريبو (جيت هاب بيدج سقفه ١٠٠ ميجا للملف): بنرفعها على Vimeo أو درايف ونحط اللينك المباشر في vf.
- لو اللينك m3u8 (HLS) محتاجين مشغل hls.js؛ mp4 شغال من غير أي إضافة.

## ضغط ملفات المدرسين بـ ffmpeg
الهدف: 720p، CRF 23، صوت 128k، وfaststart عشان يبدأ يشتغل قبل ما ينزل كله.

    # ملف واحد
    ffmpeg -i input.mp4 \
      -vf "scale=-2:720:flags=lanczos" \
      -c:v libx264 -preset slow -crf 23 -profile:v high -level 4.0 -pix_fmt yuv420p \
      -c:a aac -b:a 128k -ac 2 \
      -movflags +faststart \
      lesson-01.mp4

    # نسخة أخف للنت الضعيف (540p)
    ffmpeg -i input.mp4 -vf "scale=-2:540:flags=lanczos" \
      -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p \
      -c:a aac -b:a 96k -ac 2 -movflags +faststart lesson-01-540.mp4

    # فحص الناتج
    ffprobe -v error -show_entries format=duration,size,bit_rate -of default=nw=1 lesson-01.mp4

    # مجلد كامل مرة واحدة
    for f in raw/*.mp4; do
      ffmpeg -i "$f" -vf "scale=-2:720:flags=lanczos" \
        -c:v libx264 -preset slow -crf 23 -profile:v high -level 4.0 -pix_fmt yuv420p \
        -c:a aac -b:a 128k -ac 2 -movflags +faststart "out/$(basename "$f")"
    done

## الاشتراك (سويتش مقفول)
في assets/data.js: flags: { accounts: false, paywall: false }. مقفول افتراضيًا: كل حاجة مفتوحة ومفيش تحصيل.
لما يبقى فيه طريقة دفع: paywall: true بيقفل العناصر لحساب مش مفعّل (st.account.active)، ومفيش أي كود تاني محتاج يتغير.
