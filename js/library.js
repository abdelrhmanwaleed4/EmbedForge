// Fictional, editable starting points. No external assets or server IDs.
export const GROUPS = [
  ['community', '◈', 'Community', 'المجتمع'],
  ['updates', '◫', 'Updates', 'التحديثات'],
  ['support', '◉', 'Support', 'الدعم'],
  ['events', '✦', 'Events', 'الفعاليات'],
  ['engagement', '◇', 'Engagement', 'التفاعل'],
  ['operations', '▤', 'Operations', 'إدارة السيرفر'],
  ['moderation', '⬡', 'Moderation', 'الإشراف'],
  ['showcase', '△', 'Showcase', 'العرض'],
];

// Category, key, label EN/AR, headline EN/AR, body EN/AR, then editable field tuples.
export const PRESETS = [
  ['community','welcome','Welcome card','بطاقة ترحيب','Welcome to the server!','أهلًا بيك في السيرفر!', 'Glad you made it. Say hello, pick your roles, and make yourself at home.', 'نورتنا! عرّفنا بنفسك، اختار رتبك، وخد راحتك معانا.', [
    ['01 / Start here','01 / ابدأ هنا','Read the rules and grab your roles.','اقرأ القوانين واختار رتبك.'], ['02 / Say hello','02 / سلّم علينا','Tell us what brought you here.','قول لنا إيه اللي جابك هنا.']]],
  ['community','rules','Server rules','قوانين السيرفر','A good place for everyone','مكان لطيف لكل الناس','Read these before posting. If something seems off, ask a moderator.','اقرأ القوانين قبل ما تكتب. لو حاجة مش واضحة، اسأل مشرف.', [
    ['Respect','الاحترام','No harassment or personal attacks.','ممنوع المضايقات أو الهجوم الشخصي.'], ['Keep it tidy','تنظيم الرومات','No spam. Use the right channel.','بلاش سبام واستخدم الروم المناسب.'], ['Report issues','الإبلاغ','Contact the moderation team privately.','تواصل مع فريق الإشراف على الخاص.']]],
  ['community','roles','Role menu','قائمة الرتب','Make the server yours','ظبّط السيرفر على ذوقك','Pick the roles that match what you want to see.','اختار الرتب اللي تناسب الحاجات اللي عايز تشوفها.', [['Updates','التحديثات','News and release notes.','الأخبار وملاحظات الإصدارات.'],['Events','الفعاليات','Game nights and community calls.','ليالي الألعاب ومكالمات المجتمع.']]],
  ['community','faq','FAQ','الأسئلة الشائعة','Start with these answers','ابدأ بالإجابات دي','The essentials, all in one place.','أهم الإجابات كلها في مكان واحد.', [['How do I get help?','أطلب مساعدة إزاي؟','Open a ticket in the support channel.','افتح تذكرة من روم الدعم.'],['Can I post a project?','ينفع أنشر مشروع؟','Use the showcase channel and add a short description.','استخدم روم المشاريع مع وصف قصير.']]],
  ['updates','announcement','Announcement','إعلان','A quick community update','تحديث سريع للمجتمع','Here is what is changing and what you need to do next.','ده اللي هيتغيّر، وده اللي محتاج تعمله بعدها.', [['What’s new','إيه الجديد','The resources channel has been reorganized.','رتبنا روم المصادر من جديد.'],['Next step','الخطوة الجاية','Check the pinned guide.','شوف الدليل المثبت.']]],
  ['updates','release','Patch notes','ملاحظات إصدار','Version 2.4 is ready','الإصدار 2.4 جاهز','A smaller, faster update with improvements to the everyday experience.','تحديث أخف وأسرع، وفيه تحسينات للحاجات اللي بتستخدمها كل يوم.', [['Added','إضافات','New filters for community channels.','فلاتر جديدة لرومات المجتمع.'],['Fixed','إصلاحات','Mobile layout and loading states.','شكل الموبايل وحالات التحميل.']]],
  ['updates','maintenance','Maintenance','صيانة','Planned maintenance','صيانة مجدولة','Some features will be temporarily unavailable while we update the service.','بعض المميزات هتقف مؤقتًا أثناء تحديث الخدمة.', [['Window','وقت الصيانة','Saturday, 18:00–19:00 UTC','السبت، 18:00–19:00 بتوقيت UTC'],['Impact','التأثير','Dashboard and scheduled reports.','لوحة التحكم والتقارير المجدولة.']]],
  ['support','ticket','Ticket panel','لوحة التذاكر','How can we help?','نقدر نساعدك إزاي؟','Open a private ticket and tell us what happened. Never share a password or token.','افتح تذكرة خاصة وقول لنا حصل إيه. ما تبعتش باسورد أو توكن.', [['General help','مساعدة عامة','Questions about the server and roles.','أسئلة عن السيرفر والرتب.'],['Report an issue','الإبلاغ عن مشكلة','Share steps and a screenshot if available.','ابعت الخطوات وصورة لو متاحة.']]],
  ['support','bug','Bug report','بلاغ مشكلة','Report a bug','بلّغ عن مشكلة','Give the team enough detail to see the same issue.','ابعت تفاصيل كفاية عشان الفريق يقدر يشوف نفس المشكلة.', [['What happened?','حصل إيه؟','Describe the issue and what you expected.','اشرح المشكلة والنتيجة اللي كنت مستنيها.'],['Steps to reproduce','خطوات التكرار','List the steps, device, and app version.','اكتب الخطوات والجهاز وإصدار التطبيق.']]],
  ['support','resolved','Ticket resolved','تذكرة اتحلّت','Your ticket is closed','تم إغلاق تذكرتك','Thanks for bringing this to our attention. If it returns, open a new ticket and mention the case below.','شكرًا إنك بلّغتنا. لو المشكلة رجعت، افتح تذكرة جديدة واكتب رقم الحالة.', [['Case','الحالة','#1024','#1024'],['Outcome','النتيجة','Permissions restored.','تم استرجاع الصلاحيات.']]],
  ['events','event','Event invite','دعوة لفعالية','Community game night','ليلة ألعاب مع المجتمع','Bring a friend and join us for a few relaxed rounds. Everyone is welcome.','هات صاحبك وتعال نلعب كام جولة على الهادي. الكل مرحب بيه.', [['When','الموعد','Friday · 20:00 UTC','الجمعة · 20:00 بتوقيت UTC'],['Where','المكان','#events','#events']]],
  ['events','giveaway','Giveaway','سحب على جايزة','Enter the giveaway','شارك في السحب','To enter, follow the instructions in the giveaway channel.','عشان تشارك، اتبع التعليمات في روم السحب.', [['Prize','الجايزة','One supporter role for a month.','رتبة داعم لمدة شهر.'],['Deadline','آخر موعد','Sunday · 19:00 UTC','الأحد · 19:00 بتوقيت UTC']]],
  ['events','tournament','Tournament','بطولة','Duo tournament','بطولة ثنائيات','Sign up with a teammate before the bracket is announced.','سجّل مع زميلك قبل ما جدول المباريات ينزل.', [['Format','النظام','Best of three · single elimination','الأفضل من 3 · خروج مغلوب'],['Sign-up','التسجيل','Post both player names in #signups.','اكتب أسماء اللاعبين في #signups.']]],
  ['engagement','poll','Poll','استطلاع','Pick our next event','اختار فعاليتنا الجاية','Vote for the option you would actually turn up for.','صوّت للحاجة اللي فعلًا حابب تحضرها.', [['Option A','الاختيار أ','Community games','ألعاب جماعية'],['Option B','الاختيار ب','Open Q&A','أسئلة وأجوبة']]],
  ['engagement','suggestion','Suggestions','اقتراحات','Share your idea','شارك فكرتك','Tell us what you would change and how it would help the server.','قول لنا عايز تغيّر إيه وإزاي ده هيفيد السيرفر.', [['Useful details','تفاصيل مفيدة','Describe the problem and give a simple example.','اشرح المشكلة وحط مثال بسيط.'],['Review','المراجعة','Staff reads new ideas every week.','الفريق بيراجع الأفكار الجديدة كل أسبوع.']]],
  ['engagement','milestone','Milestone','إنجاز','We reached 1,000 members!','وصلنا لـ 1,000 عضو!', 'Thanks for making this place what it is. Drop a favorite server memory in chat.','شكرًا إنكم خليتوا المكان ده زي ما هو. شاركونا بأحلى ذكرى من السيرفر.', [['Milestone','الإنجاز','1,000 members','1,000 عضو']]],
  ['operations','status','Service status','حالة الخدمة','All systems operational','كل الأنظمة شغالة','This is a sample status message. Update each component before publishing.','ده مثال لرسالة حالة. حدّث حالة كل جزء قبل النشر.', [['Bot','البوت','Operational','شغال'],['Dashboard','لوحة التحكم','Operational','شغالة'],['Background jobs','المهام الخلفية','Operational','شغالة']]],
  ['operations','incident','Incident update','تحديث مشكلة','We’re investigating a delay','بنراجع سبب التأخير','Some jobs may take longer to complete. We will update this message when we know more.','بعض المهام ممكن تتأخر. هنحدّث الرسالة لما نعرف تفاصيل أكتر.', [['Impact','التأثير','Scheduled notifications','التنبيهات المجدولة'],['Next update','التحديث الجاي','In 30 minutes','بعد 30 دقيقة']]],
  ['operations','staff','Staff handoff','تسليم للكادر','Staff shift handoff','تسليم وردية الكادر','Use this summary to hand over open work to the next shift.','استخدم الملخص ده عشان تسلّم الشغل المفتوح للوردية الجاية.', [['Open items','مهام مفتوحة','Review the queue and check escalated reports.','راجع الطابور والبلاغات اللي اترفعت.'],['Priority','الأولوية','Follow up on overdue tickets first.','تابع التذاكر المتأخرة الأول.']]],
  ['operations','schedule','Weekly schedule','جدول أسبوعي','This week at a glance','الأسبوع ده بسرعة','A single post for everything coming up.','رسالة واحدة فيها كل اللي جاي.', [['Wednesday','الأربعاء','Community office hours','ساعة أسئلة للمجتمع'],['Friday','الجمعة','Game night','ليلة ألعاب']]],
  ['showcase','project','Project showcase','عرض مشروع','Meet our latest project','اتعرّف على أحدث مشروع لينا','Show what you built, who it helps, and where people can try it.','ورّي الناس بنيت إيه، مين هيستفيد منه، وفين يقدروا يجربوه.', [['What it does','بيعمل إيه','Organizes shared resources in one place.','بيرتب المصادر المشتركة في مكان واحد.'],['Try it','جرّبه','Set the title link to your project.','حط رابط مشروعك في رابط العنوان.']]],
  ['showcase','stream','Live stream','بث مباشر','We’re live now','إحنا لايف دلوقتي','Join the stream and say hello in chat.','ادخل البث وسلّم علينا في الشات.', [['On stream','في البث','Live build and chat Q&A','بناء مباشر وأسئلة من الشات'],['Watch','اتفرّج','Set the title link to your live channel.','حط رابط قناة البث في رابط العنوان.']]],
  ['showcase','resource','Resource drop','مشاركة مصدر','Resource of the week','مصدر الأسبوع','Share a tool, guide, or reference worth keeping.','شارك أداة أو دليل أو مرجع يستاهل يتحفظ.', [['Best for','مناسب لـ','Getting started quickly','البداية السريعة'],['How to use it','طريقة الاستخدام','Add a link and write one useful tip.','ضيف الرابط ونصيحة مفيدة.']]],
];

const COLORS = {
  community:'#7DE8C5', updates:'#9AA7FF', support:'#62C9F3', events:'#CEA2FF',
  engagement:'#FF9DB9', operations:'#F9C480', showcase:'#A9DDFF',
};

export function createLibrary(base) {
  return PRESETS.map(([group, key, en, ar, title, titleAr, body, bodyAr, fields]) => ({
    group, key, names: { en, ar },
    prefill(lang) {
      const rtl = lang === 'ar';
      return {
        ...base(), color: key === 'welcome' ? '#F5F2EA' : COLORS[group], title: rtl ? titleAr : title,
        description: rtl ? bodyAr : body, footer: rtl ? 'مجتمع بيكون' : 'Beacon Community',
        author: rtl ? GROUPS.find((g) => g[0] === group)[3] : GROUPS.find((g) => g[0] === group)[2],
        fields: fields.map(([n, nAr, v, vAr]) => ({ name: rtl ? nAr : n, value: rtl ? vAr : v, inline: fields.length <= 3 })),
        showTimestamp: false,
      };
    },
  }));
}
