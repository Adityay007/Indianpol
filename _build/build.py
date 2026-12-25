"""Rebuilds every page. Run from the repository root:  python3 _build/build.py"""
import json, os, datetime
U='https://indianpol.com'; TEL='+918052902267'; WA='https://wa.me/918052902267'
WAT=WA+'?text=Hi%2C%20I%20want%20to%20know%20more%20about%20IndianPol'
MARK='<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="6" fill="#5b2fc4"/><path d="M8 10h16M8 16h16M8 22h7" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/><path d="m18.500 22 2.500 2.500 4.500-5" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'
NAV=[('/#modules','Platform'),('/#who','Who it is for'),('/#setup','Setup'),('/#security','Security'),('/guides/grievance-register/','Free guide'),('/hi/','हिन्दी')]
NAVH=[('#modules','सुविधाएँ'),('#who','किसके लिए'),('#setup','शुरुआत'),('/','English')]
PAGES=[('/grievance-management-software/','Grievance management'),('/volunteer-management-software/','Volunteer management'),('/political-crm/','Political CRM')]
ROLES=[('/mla-office-software/','MLAs and MLCs'),('/mp-constituency-management/','Members of Parliament'),('/ward-management-software/','Councillors'),('/panchayat-management/','Panchayat leaders')]
urls=[]
def li(items): return ''.join(f'<li><a href="{a}">{b}</a></li>' for a,b in items)
def page(path,title,desc,body,lang='en',crumb=None,index=True):
    hi=lang=='hi'; nav=NAVH if hi else NAV
    links=''.join(f'<a href="{a}"'+(' lang="hi"' if b=='हिन्दी' else '')+f'>{b}</a>' for a,b in nav)
    g=[{"@type":"Organization","@id":U+"/#org","name":"IndianPol","url":U+"/","logo":U+"/assets/icon-512.png","contactPoint":{"@type":"ContactPoint","telephone":TEL,"contactType":"sales","areaServed":"IN"}}]
    if path=='/': g+=[{"@type":"WebSite","name":"IndianPol","url":U+"/","publisher":{"@id":U+"/#org"}},{"@type":"SoftwareApplication","name":"IndianPol","url":U+"/","applicationCategory":"BusinessApplication","operatingSystem":"Web, Android, iOS","description":desc,"publisher":{"@id":U+"/#org"}}]
    if crumb: g.append({"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":U+"/"},{"@type":"ListItem","position":2,"name":crumb,"item":U+path}]})
    alt=f'<link rel="alternate" hreflang="en-IN" href="{U}/"><link rel="alternate" hreflang="hi-IN" href="{U}/hi/"><link rel="alternate" hreflang="x-default" href="{U}/">' if path in('/','/hi/') else ''
    demo='#contact' if 'id="contact"' in body else '/#contact'
    head=f'''<!doctype html>
<html lang="{lang}-IN">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
{f'<link rel="canonical" href="{U}{path}">' if index else '<meta name="robots" content="noindex">'}{alt}
<meta property="og:type" content="website"><meta property="og:site_name" content="IndianPol"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{U}{path}"><meta property="og:image" content="{U}/assets/share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icon-512.png"><meta name="theme-color" content="#24164f">
<link rel="preload" href="/assets/anek-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/site.css">
<script type="application/ld+json">{json.dumps({"@context":"https://schema.org","@graph":g},ensure_ascii=False)}</script>
</head>
<body>
<a class="skip" href="#main">{'मुख्य सामग्री पर जाएँ' if hi else 'Skip to content'}</a>
<header class="top"><div class="w"><a class="logo" href="{'/hi/' if hi else '/'}">{MARK}IndianPol</a><nav aria-label="Main">{links}</nav>
<a class="btn" href="{demo}">{'डेमो बुक करें' if hi else 'Book a demo'}</a><details class="menu"><summary>{'मेन्यू' if hi else 'Menu'}</summary><div>{links}</div></details></div></header>
<main id="main">
'''
    foot=f'''
</main>
<footer><div class="w"><div class="fg"><div><a class="logo" href="/">{MARK}IndianPol</a><p>Constituency management software for political offices in India.</p><p><a href="tel:{TEL}">+91 80529 02267</a><br><a href="{WAT}" rel="noopener">Chat on WhatsApp</a></p></div>
<div><p class="h">Platform</p><ul>{li(PAGES)}</ul></div><div><p class="h">Who it is for</p><ul>{li(ROLES)}</ul></div><div><p class="h">More</p><ul>{li([('/guides/grievance-register/','Grievance register guide'),('/#faq','Questions'),('/privacy/','Privacy policy'),('/hi/','हिन्दी')])}</ul></div></div>
<p class="fb">© {datetime.date.today().year} IndianPol. Built in India.</p></div></footer>
<script src="/assets/site.js" defer></script>
</body>
</html>
'''
    out='404.html' if path=='/404' else path.strip('/')+('/' if path!='/' else '')+'index.html'
    if os.path.dirname(out): os.makedirs(os.path.dirname(out),exist_ok=True)
    open(out,'w',encoding='utf-8').write(head+body+foot)
    if index: urls.append(path)

STATES='Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chhattisgarh|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu &amp; Kashmir|Jharkhand|Karnataka|Kerala|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal|Other'.split('|')
RO=['Member of Parliament (MP)','Member of Legislative Assembly (MLA)','Member of Legislative Council (MLC)','Municipal councillor','Zila Panchayat member','Party organisation','Constituency office staff','Political consultant','Other']
CH=['Managing citizen grievances','Coordinating volunteers and field workers','Building a digital presence','Seeing what is happening across wards','Running the constituency office','Communicating with citizens','All of these']
def opts(l): return ''.join(f'<option>{x}</option>' for x in l)
def form(hi=False):
    t=dict(h='निजी डेमो बुक करें',p='कुछ जानकारी दीजिए। हमारी टीम 24 घंटे के भीतर आपसे संपर्क करेगी। कोई बाध्यता नहीं है।',n='पूरा नाम',r='आपकी भूमिका',c='निर्वाचन क्षेत्र (वैकल्पिक)',s='राज्य',m='मोबाइल नंबर',q='सबसे बड़ी चुनौती (वैकल्पिक)',sel='चुनें',b='डेमो बुक करें',pr='हम यह जानकारी केवल आपसे संपर्क करने के लिए उपयोग करते हैं।',pl='गोपनीयता नीति',snd='भेजा जा रहा है…',fail='अनुरोध नहीं भेजा जा सका। दोबारा कोशिश करें या +91 80529 02267 पर कॉल करें।',ok='आपका अनुरोध मिल गया',okp='हम 24 घंटे के भीतर आपके दिए नंबर पर संपर्क करेंगे।',o='या सीधे बात करें',w='WhatsApp पर बात करें') if hi else dict(h='Book a private demo',p='Tell us a little about your office. We will contact you within 24 hours, and there is no obligation.',n='Full name',r='Your role',c='Constituency (optional)',s='State',m='Mobile number',q='Biggest challenge right now (optional)',sel='Select',b='Book a demo',pr='We use these details only to contact you about IndianPol.',pl='Privacy policy',snd='Sending…',fail='Your request was not sent. Try again, or call +91 80529 02267.',ok='Your request has been received',okp='We will contact you within 24 hours on the number you gave.',o='Or talk to us directly',w='Chat on WhatsApp')
    return f'''<section class="wash" id="contact"><div class="w two"><div><h2>{t['h']}</h2><p>{t['p']}</p><p style="margin-top:24px"><strong>{t['o']}</strong><br><a href="tel:{TEL}">+91 80529 02267</a><br><a href="{WAT}" rel="noopener">{t['w']}</a></p></div>
<div><form id="demo" action="https://formspree.io/f/mbdeawgv" method="post" data-sending="{t['snd']}" data-fail="{t['fail']}"><input type="hidden" name="_subject" value="New IndianPol demo request"><div class="hp" aria-hidden="true"><input name="_gotcha" tabindex="-1" autocomplete="off" aria-label="Leave empty"></div>
<div><label for="n">{t['n']}</label><input id="n" name="name" autocomplete="name" required></div>
<div><label for="m">{t['m']}</label><input id="m" name="mobile" type="tel" inputmode="tel" autocomplete="tel" pattern="[0-9+ \\-]{{10,16}}" title="10 digits" required></div>
<div><label for="r">{t['r']}</label><select id="r" name="role" required><option value="">{t['sel']}</option>{opts(RO)}</select></div>
<div><label for="s">{t['s']}</label><select id="s" name="state" required><option value="">{t['sel']}</option>{opts(STATES)}</select></div>
<div class="f"><label for="c">{t['c']}</label><input id="c" name="constituency"></div>
<div class="f"><label for="q">{t['q']}</label><select id="q" name="challenge"><option value="">{t['sel']}</option>{opts(CH)}</select></div>
<p class="f note">{t['pr']} <a href="/privacy/">{t['pl']}</a></p><p class="f msgbox" role="alert"></p><div class="f"><button class="btn">{t['b']}</button></div></form>
<div class="ok" id="ok" tabindex="-1" hidden><h3>{t['ok']}</h3><p>{t['okp']}</p></div></div></div></section>'''
def desk(hi=False):
    M=[('Ward 4','No water supply, main road','Office PA','Open','Sir, main road pe 3 din se paani nahi aa raha. Ward 4.'),('Ward 7','Street light not working, sector B','Ward lead','Open','Street light band hai sector B mein, please dekhiye.'),('Ward 2','Pension application pending','Office PA','Open','Pitaji ki pension file kahan tak pahunchi?')]
    L=dict(a='Messages coming in',b='The office register',x='Log this request',d='Logged as no.',h=['No.','Ward','Request','Owner','Status'],n='Try it: tap a message. All entries are sample data.') if not hi else dict(a='आने वाले संदेश',b='कार्यालय रजिस्टर',x='रजिस्टर में दर्ज करें',d='दर्ज, नंबर',h=['नं.','वार्ड','अनुरोध','ज़िम्मेदार','स्थिति'],n='किसी संदेश पर टैप करके देखें। सभी प्रविष्टियाँ नमूना हैं।')
    ms=''.join(f'<button class="msg" data-w="{w}" data-i="{i}" data-o="{o}" data-s="{s}" data-done="{L["d"]}">{m}<b>{L["x"]}</b></button>' for w,i,o,s,m in M)
    R=[('214','Ward 11','Pothole near school gate','Ward lead','In review','wait'),('213','Ward 9','Scholarship document forwarded','Office PA','Resolved','done'),('212','Ward 6','Drainage overflow','Ward lead','In review','wait')]
    rs=''.join(f'<tr><td>{a}</td><td>{b}</td><td>{c}</td><td class="hide">{d}</td><td class="s-{k}">{e}</td></tr>' for a,b,c,d,e,k in R)
    hs=''.join(f'<th scope="col"{" class=hide" if i==3 else ""}>{x}</th>' for i,x in enumerate(L['h']))
    return f'<div class="desk"><div class="in"><h2>{L["a"]}</h2>{ms}</div><div class="reg"><h2>{L["b"]}</h2><table><thead><tr>{hs}</tr></thead><tbody id="reg">{rs}</tbody></table><p class="note">{L["n"]}</p><p id="live" class="hp" aria-live="polite"></p></div></div>'
def faq(q): return '<div class="faq">'+''.join(f'<details><summary>{a}</summary><p>{b}</p></details>' for a,b in q)+'</div>'
def pair(x): return '<ul class="rows pair">'+''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a,b in x)+'</ul>'

home=f'''<section class="hero"><div class="w"><h1>Run your constituency office properly, not from WhatsApp</h1>
<p class="lead">IndianPol is constituency management software for MLAs, MPs, councillors and panchayat leaders. Track every citizen grievance, organise volunteers and see what each ward needs, all in one place.</p>
<div class="acts"><a class="btn" href="#contact">Book a demo</a><a class="btn alt" href="{WAT}" rel="noopener">Chat on WhatsApp</a></div>{desk()}</div></section>
<section class="wash"><div class="w two"><div><h2>Where requests get lost today</h2><p>Serving lakhs of citizens is a serious management job. Most offices do it with WhatsApp groups, paper registers and spreadsheets.</p></div><ul class="rows">
<li><h3>Requests disappear in chats</h3><p>Grievances arrive across many groups, with no record of who is handling what.</p></li>
<li><h3>Nobody can say what is still open</h3><p>Without one list, you cannot see which wards are waiting or which cases are overdue.</p></li>
<li><h3>Volunteers are organised by phone call</h3><p>Every event means a new round of calls, broadcasts and follow-ups.</p></li>
<li><h3>Staff spend the day searching</h3><p>Hours go into finding old messages and papers instead of helping citizens.</p></li></ul></div></section>
<section id="modules"><div class="w"><h2>Six modules that share one record</h2><p style="margin-bottom:28px">Log a request once, and your office, ward leads and reports all work from the same entry.</p>{pair([
('<a href="/grievance-management-software/">Grievance management</a>','Log requests from phone, visits and online. Assign them by ward, category or priority, set deadlines and tell the citizen when the case is resolved.'),
('<a href="/volunteer-management-software/">Volunteer management</a>','Keep a ward-wise list of workers, give them tasks, coordinate events and see who is active.'),
('<a href="/political-crm/">Citizen and contact records</a>','A structured database of citizens, ward leaders and key contacts, each with a complete history.'),
('Communication','Reach the right ward or group by SMS, WhatsApp and email, with delivery tracking.'),
('Constituency analytics','Compare wards, follow resolution rates and spot problems that keep returning.'),
('Digital presence and reputation','A professional leader website, managed social media, and monitoring of what citizens are saying.')])}</div></section>
<section class="wash" id="who"><div class="w"><h2>Built for the office you hold</h2><ul class="who">
<li><a href="/mla-office-software/"><strong>MLAs and MLCs</strong>Requests, ward visibility and volunteers for an assembly constituency.</a></li>
<li><a href="/mp-constituency-management/"><strong>Members of Parliament</strong>One view across every assembly segment, with access for coordinators.</a></li>
<li><a href="/ward-management-software/"><strong>Municipal councillors</strong>Water, roads, lighting and garbage complaints, sorted and followed up.</a></li>
<li><a href="/panchayat-management/"><strong>Panchayat leaders</strong>Scheme beneficiaries and development works, on a phone with a weak signal.</a></li></ul>
<p style="margin-top:26px">Party organisations can also manage several constituencies together, with local access controls. <a href="#contact">Ask us about this</a>.</p></div></section>
<section id="setup"><div class="w two"><div><h2>Working in 7 days</h2><p>Our team does the setup and brings in your existing lists. Most office staff are comfortable after 2 to 3 hours of training.</p><p>Plans are quarterly or annual, with no long-term lock-in.</p></div><ol class="days">
<li><h3>Consultation</h3><p><b>Day 1.</b> A confidential 60-minute session on your constituency, team and current way of working.</p></li>
<li><h3>Configuration</h3><p><b>Days 2 to 4.</b> We set up your wards and staff roles, and move your contacts and volunteer records.</p></li>
<li><h3>Training</h3><p><b>Days 5 and 6.</b> Your staff and volunteer leads practise with real situations from your office.</p></li>
<li><h3>Go live</h3><p><b>Day 7 onward.</b> You start work with a dedicated account manager and monthly check-in calls.</p></li></ol></div></section>
<section class="dark" id="security"><div class="w two"><div><h2>Your constituency data stays yours</h2><p>IndianPol never sells or shares your data, runs no ads, and does not analyse your political data for third parties.</p></div><ul class="rows">
<li><h3>Encrypted</h3><p>AES-256 for stored data and TLS 1.3 while it travels.</p></li><li><h3>Hosted in India</h3><p>Your data is stored on servers located in India.</p></li>
<li><h3>Access by role</h3><p>You decide who can see, edit or export, down to ward level.</p></li><li><h3>Full audit trail</h3><p>Every action is logged with the user and the time.</p></li></ul></div></section>
<section id="about"><div class="w"><h2>Why we built this</h2><blockquote>“We spent years working alongside political offices across India and saw the same problem everywhere: capable leaders trying to serve citizens with tools built for something else. Better-organised political offices lead to better-served citizens.”</blockquote><p style="margin-top:18px">The founders, IndianPol</p></div></section>
<section id="faq"><div class="w two"><div><h2>Questions leaders ask us</h2><p>Something else on your mind? <a href="{WAT}" rel="noopener">Ask on WhatsApp</a>.</p></div>{faq([
('What is constituency management software?','It is one system for the work of a political office: recording citizen requests, assigning them to staff, tracking them until they are resolved, coordinating volunteers and reporting on each ward.'),
('Is IndianPol only for elections?','No. It is built for year-round constituency work, not as an election campaign tool.'),
('How much does it cost?','The price depends on the size of your constituency, the number of users, the modules you need and the level of support. We give you a clear figure during the consultation.'),
('Does it work on mobile?','Yes. It works on Android and iOS phones, so your team can log requests, update cases and coordinate volunteers from the field.'),
('We already use WhatsApp and Excel. What happens to them?','We bring in your existing contact lists, volunteer records and structured data. You can keep using WhatsApp for everyday conversation, while important requests get an owner and a record in IndianPol.'),
('Who can see our data?','Only the people in your office that you authorise. Our support team has strict, limited access, used only to help you.')])}</div></section>{form()}'''
page('/','Constituency Management Software for MLAs and MPs | IndianPol','Constituency management software for MLAs, MPs, councillors and panchayat leaders in India. Track grievances, organise volunteers and see every ward.',home)

def sub(path,title,desc,name,h1,lead,secs,qs,rel):
    b=f'<div class="w"><p class="crumb"><a href="/">Home</a> / {name}</p></div><section class="page"><div class="w"><h1 style="font-size:clamp(35px,5vw,56px)">{h1}</h1><p class="lead">{lead}</p><div class="acts"><a class="btn" href="#contact">Book a demo</a><a class="btn alt" href="{WAT}" rel="noopener">Chat on WhatsApp</a></div></div></section>'
    for i,(h,p,x) in enumerate(secs): b+=f'<section{" class=wash" if i%2==0 else ""}><div class="w"><h2>{h}</h2><p style="margin-bottom:26px">{p}</p>{x}</div></section>'
    b+=f'<section{" class=wash" if len(secs)%2==0 else ""}><div class="w two"><div><h2>Common questions</h2><p>Related: '+', '.join(f'<a href="{a}">{t.lower() if t[0]!="M" and t!="Political CRM" else t}</a>' for a,t in rel)+f'</p></div>{faq(qs)}</div></section>'
    page(path,title,desc,b+form(),crumb=name)
def tbl(h,rows): return '<div class="scroll"><table><thead><tr>'+''.join(f'<th scope="col">{x}</th>' for x in h)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{c}</td>' for c in r)+'</tr>' for r in rows)+'</tbody></table></div>'
G,V,C=PAGES; A,P,W,N=ROLES; GU=('/guides/grievance-register/','the free register guide')
sub(G[0],'Grievance Management Software for MLA and MP Offices | IndianPol','Log, assign and track every citizen grievance in your political office, with ward-wise reports, deadlines and updates to the citizen when a case is resolved.',G[1],'Grievance management software for political offices','Every request that reaches your office gets a number, an owner and a deadline, and stays on the list until it is resolved.',
[('What happens to one request','The same five steps apply whether a citizen calls, visits or writes online.',pair([('Received','Staff log the citizen, ward and problem, wherever the request came from.'),('Assigned','It goes to the right person by ward, category or priority.'),('Followed up','A deadline is set, and an alert is raised when a case runs late.'),('Resolved','The result is recorded and the citizen is notified.'),('Reported','You see resolution rates, open cases and trends by ward.')])),
('Compared with WhatsApp and paper','A chat is good for conversation. A grievance needs a record.',tbl(['What you need to know','WhatsApp or paper','IndianPol'],[('Who is handling it?','Ask around','Named owner on every case'),('Is it late?','Someone has to remember','Deadline and escalation alert'),('What is open in Ward 7?','Search old messages','Filter by ward'),('Was the citizen told?','Often unclear','Notified on resolution'),('Who changed the record?','No history','Logged with user and time')]))],
[('Can we log requests from people who walk in?','Yes. Phone calls, visits and online requests all go into the same list.'),('Can different staff see different wards?','Yes. Access can be limited by role and by ward.'),('We are not ready for software. Where do we start?','Start with a good register. Our <a href="/guides/grievance-register/">free guide and template</a> shows the columns and the weekly routine.')],[A,W,GU])
sub(V[0],'Volunteer Management Software for Political Teams | IndianPol','Organise party workers and volunteers ward by ward. Assign tasks, coordinate events, track attendance and message the right group from your phone.',V[1],'Volunteer management for political teams','Turn a long contact list into a ward-wise team you can organise from your phone.',
[('Know your team','Keep one current list instead of many copies in different phones.',pair([('Ward-wise database','Profiles, ward assignments and skills for each volunteer or karyakarta.'),('Tasks and events','Give each person a clear task and record check-ins at events.'),('Activity','See who is active, who is unavailable and where you need more people.'),('Group messages','Send to one ward or one team, and track delivery.')]))],
[('Can we import our existing volunteer list?','Yes. Our team moves your existing volunteer records during setup.'),('Can a ward lead manage only their own team?','Yes. Local access controls limit what each person can see and change.')],[A,C,P])
sub(C[0],'Political CRM Software for India | IndianPol','A political CRM for Indian constituency offices: ward-wise citizen records, contact history, tasks and segmented communication, hosted in India.',C[1],'A political CRM made for constituency work','Keep citizens, ward leaders and key contacts in one place, with the full history of what each person asked and what your office did.',
[('What the record holds','Most CRMs are built for sales. Here, the important history is service.',pair([('Citizen','Contact details, ward and every past case.'),('Case history','Requests, assignments, escalations and results.'),('Office tasks','What staff need to do next, and by when.'),('Communication','Messages sent by ward, issue or interest, with delivery tracking.')])),
('Handle personal data with care','A list of citizens is sensitive. Collect only what the office needs, tell people why you are collecting it, and limit who can export it.','<ul class="t"><li>Role-based and ward-level access</li><li>An audit trail for every action</li><li>Encrypted storage on servers in India</li></ul>')],
[('Is this an election campaign tool?','No. IndianPol is designed for year-round constituency work.'),('Can we move data from Excel?','Yes. We bring in contact lists and other structured data during setup.')],[G,V,P])
sub(A[0],'MLA Office Management Software | IndianPol','MLA office management software to track citizen requests, see open cases by ward, organise volunteers and keep a professional public presence year-round.','MLA office software','MLA office management software','An MLA answers to lakhs of citizens. IndianPol gives your office one list of what they asked for, who is handling it and what is late.',
[('What changes in your office','Your staff keep doing the same work, with a system behind it.',tbl(['Today','With IndianPol'],[('Hundreds of messages a day with no system','Every request logged, assigned and tracked'),('No view of which wards are underserved','Open cases and trends for each ward'),('Volunteers mobilised by hand','An organised network, ready for tasks and events'),('Little public presence between elections','A professional online presence all year')])),
('Who uses it','Each person sees what they need.',pair([('You','Open cases, late cases and ward trends.'),('Your PA and office staff','New requests, assignments and follow-ups.'),('Ward leads','Their own ward’s cases and volunteers.')]))],
[('How long does setup take?','Most offices are working within 7 days, including training.'),('Do my staff need computers?','No. The platform works on Android and iOS phones.')],[G,V,GU])
sub(P[0],'MP Constituency Management Software | IndianPol','Constituency management for Members of Parliament: one dashboard across every assembly segment, coordinator access and project tracking.','MP constituency management','Constituency management for Members of Parliament','A parliamentary constituency spans several assembly segments and lakhs of citizens. IndianPol brings them into one view.',
[('Local work, central view','Coordinators run their own segment while your office sees the whole constituency.',tbl(['Today','With IndianPol'],[('Segment coordinators work separately','Access for each segment, with central reporting'),('No single view of the constituency','One dashboard across all segments'),('Projects tracked by hand','Progress logged for each development project'),('Different messages in each area','Communication managed from one place')]))],
[('Can coordinators be limited to one segment?','Yes. Access can be set for each segment.'),('Can we track development projects?','Yes. Project progress can be logged and followed.')],[A,G,C])
sub(W[0],'Ward Management Software for Municipal Councillors | IndianPol','Ward management software for municipal councillors. Sort water, road, lighting and garbage complaints, follow up with departments and update citizens.','Ward management','Ward management software for municipal councillors','Water, roads, street lights, garbage. Record each complaint, send it to the right department and tell the citizen when it is done.',
[('From complaint to closure','Ward problems are local and urgent, so the process has to be quick.',pair([('Sort','Every complaint gets a category when it is logged.'),('Escalate','Built-in steps for taking a case to the right department.'),('Update','Citizens are notified automatically when the case is resolved.'),('Compare','See which problems return most often in your ward.')]))],
[('Will citizens know the status of their complaint?','They are notified when it is resolved.'),('Is it suitable for one ward?','Yes. The setup and price depend on the size of your area and team.')],[G,V,GU])
sub(N[0],'Panchayat Management Software for Local Leaders | IndianPol','Software for panchayat leaders to keep scheme beneficiary records, track development works and follow citizen requests from a phone.','Panchayat management','Software for panchayat leaders','Keep scheme records, development works and citizen requests together, on the phone you already carry.',
[('Made for village work','Offices are small, distances are long and the signal is not always good.',pair([('Scheme beneficiaries','Scheme-wise records that show who has applied and what is pending.'),('Development works','Follow each project with milestones.'),('Citizen requests','Log a problem on the spot and follow it with the block office.'),('Low bandwidth','Designed for phones and rural connections.')]))],
[('Do we need a computer?','No. IndianPol works on Android and iOS phones.'),('Will someone train us?','Yes. Training is part of the setup.')],[G,W,GU])

cols=[('Token number','Lets anyone find the case again'),('Date received','Shows how long the citizen has waited'),('Name and mobile','So you can tell them the result'),('Ward or village','Shows where problems collect'),('Category','Water, road, electricity, pension and so on'),('Problem in one line','Keeps the list readable'),('Staff owner','One person, never “the office”'),('Department and reference','Needed for every follow-up'),('Due date','Makes a late case visible'),('Status','Open, in progress, resolved or cannot be done'),('Citizen informed','A case is not finished until they know')]
page(GU[0],'MLA Office Grievance Register: Format and Free Template','How to set up a grievance register in an MLA, MP or councillor’s office: the columns to use, a daily and weekly routine, and a free template for Excel.',f'''<div class="w"><p class="crumb"><a href="/">Home</a> / Grievance register guide</p></div><article class="page"><div class="w prose"><h1 style="font-size:clamp(34px,5vw,52px)">How to set up a grievance register in a political office</h1>
<p class="lead">You do not need software to stop losing citizens’ requests. You need one list, one owner for each case and one weekly review.</p><div class="acts"><a class="btn" href="/assets/grievance-register-template.csv" download>Download the template</a></div><p class="note">A CSV file that opens in Excel and Google Sheets.</p>
<h2>The columns to use</h2>{tbl(['Column','Why it matters'],cols)}
<h2>The rule that makes it work</h2><p>Every request goes into the register before anyone acts on it. That includes a request made at a wedding, a call to your personal number and a message in a group. If it is not in the register, the office has not received it.</p>
<h2>A simple routine</h2><h3>When a request arrives</h3><ol class="t"><li>Write it in the register and give the citizen the token number.</li><li>Choose one staff owner and a due date.</li><li>Record the department, and the letter or reference number once you have it.</li></ol>
<h3>Every morning</h3><p>Look at the cases due today and those already late. Each owner says what the next step is.</p>
<h3>Every week</h3><p>Count new, closed and late cases for each ward. A category that keeps returning is usually one larger problem, such as an old pipeline, and deserves its own meeting with the department.</p>
<h2>Closing a case honestly</h2><p>Some requests cannot be met. Record the reason and tell the citizen. People accept a clear no more easily than silence, and your list stays truthful.</p>
<h2>Protect people’s information</h2><p>The register holds names, phone numbers and private problems. Limit who can open it, do not post photos of it in groups, and use the numbers only for the purpose the citizen gave them.</p>
<h2>When a spreadsheet is no longer enough</h2><ul class="t"><li>Several people edit it and entries go missing.</li><li>Field workers cannot update it from a phone.</li><li>Nobody notices late cases without checking by hand.</li><li>You need different access for different wards.</li></ul><p>At that point, look at <a href="/grievance-management-software/">grievance management software</a>. IndianPol can bring in the register you have already built.</p></div></article>'''+form(),crumb='Grievance register guide')

page('/privacy/','Privacy Policy | IndianPol','How IndianPol handles the details you share through this website.',f'''<div class="w"><p class="crumb"><a href="/">Home</a> / Privacy policy</p></div><article class="page"><div class="w prose"><h1 style="font-size:clamp(34px,5vw,52px)">Privacy policy for this website</h1><p class="lead">This page covers indianpol.com. Customers’ constituency data is covered by their agreement with IndianPol.</p>
<h2>What we collect</h2><p>When you book a demo, we receive your name, mobile number, role and state, plus your constituency and main challenge if you add them.</p>
<h2>Why we collect it</h2><p>We use these details to contact you about IndianPol. We do not sell them or use them for advertising.</p>
<h2>Services involved</h2><p>The form is delivered to us by Formspree. If you message us on WhatsApp, WhatsApp’s own policy also applies. The site is hosted on GitHub Pages, which may log technical details such as your IP address. We do not use advertising or analytics cookies.</p>
<h2>Your choices</h2><p>To see, correct or delete the details you sent us, call <a href="tel:{TEL}">+91 80529 02267</a> or <a href="{WA}" rel="noopener">message us on WhatsApp</a>.</p></div></article>''',crumb='Privacy policy')

hi=f'''<section class="hero"><div class="w"><h1>अपना जनसंपर्क कार्यालय व्यवस्थित ढंग से चलाएँ, WhatsApp से नहीं</h1><p class="lead">IndianPol विधायकों, सांसदों, पार्षदों और पंचायत प्रतिनिधियों के लिए निर्वाचन क्षेत्र प्रबंधन सॉफ़्टवेयर है। हर जन शिकायत दर्ज करें, कार्यकर्ताओं को संगठित करें और हर वार्ड की स्थिति एक ही जगह देखें।</p><div class="acts"><a class="btn" href="#contact">डेमो बुक करें</a><a class="btn alt" href="{WAT}" rel="noopener">WhatsApp पर बात करें</a></div>{desk(True)}</div></section>
<section class="wash" id="modules"><div class="w"><h2>एक रिकॉर्ड, छह सुविधाएँ</h2>{pair([('जन शिकायत प्रबंधन','फ़ोन, मुलाक़ात और ऑनलाइन आए अनुरोध दर्ज करें। हर मामले को ज़िम्मेदार व्यक्ति और समय-सीमा दें, और समाधान होने पर नागरिक को सूचित करें।'),('कार्यकर्ता प्रबंधन','वार्ड के अनुसार कार्यकर्ताओं की सूची, काम, कार्यक्रम और सक्रियता।'),('नागरिक और संपर्क रिकॉर्ड','नागरिकों, वार्ड प्रमुखों और मुख्य संपर्कों का पूरा इतिहास।'),('संवाद','SMS, WhatsApp और ईमेल से सही वार्ड या समूह तक संदेश।'),('विश्लेषण','वार्डों की तुलना, समाधान की दर और बार-बार आने वाली समस्याएँ।'),('डिजिटल उपस्थिति और छवि','पेशेवर वेबसाइट, सोशल मीडिया प्रबंधन और जनता की राय पर नज़र।')])}</div></section>
<section id="who"><div class="w"><h2>किसके लिए</h2><p>विधायक, विधान परिषद सदस्य, सांसद, नगर पार्षद, पंचायत प्रतिनिधि, पार्टी संगठन और उनके कार्यालय।</p></div></section>
<section class="wash" id="setup"><div class="w two"><div><h2>7 दिनों में शुरुआत</h2><p>पूरी व्यवस्था हमारी टीम करती है और आपकी मौजूदा सूचियाँ भी जोड़ती है।</p></div><ol class="days"><li><h3>परामर्श</h3><p><b>दिन 1.</b> आपके क्षेत्र और टीम पर 60 मिनट की गोपनीय बातचीत।</p></li><li><h3>व्यवस्था</h3><p><b>दिन 2 से 4.</b> वार्ड, कर्मचारियों की भूमिकाएँ और पुराना डेटा।</p></li><li><h3>प्रशिक्षण</h3><p><b>दिन 5 और 6.</b> आपके कार्यालय की वास्तविक स्थितियों के साथ अभ्यास।</p></li><li><h3>काम शुरू</h3><p><b>दिन 7 से.</b> समर्पित अकाउंट मैनेजर के साथ।</p></li></ol></div></section>
<section class="dark"><div class="w"><h2>आपका डेटा आपका ही रहता है</h2><p>डेटा एन्क्रिप्टेड है और भारत में स्थित सर्वरों पर रखा जाता है। कौन क्या देख सकता है, यह आप तय करते हैं। हम आपका डेटा न बेचते हैं, न साझा करते हैं।</p></div></section>'''+form(True)
page('/hi/','विधायक और सांसद कार्यालय प्रबंधन सॉफ़्टवेयर | IndianPol','विधायकों, सांसदों, पार्षदों और पंचायत प्रतिनिधियों के लिए सॉफ़्टवेयर। जन शिकायतें दर्ज करें, कार्यकर्ता संगठित करें, हर वार्ड की स्थिति देखें।',hi,lang='hi')
page('/404','Page not found | IndianPol','This page does not exist.','<section class="hero"><div class="w"><h1>This page does not exist</h1><p class="lead">The link may be old or mistyped.</p><div class="acts"><a class="btn" href="/">Go to the home page</a></div></div></section>',index=False)
d=datetime.date.today().isoformat()
open('sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{U}{u}</loc><lastmod>{d}</lastmod></url>\n' for u in urls)+'</urlset>\n')
open('robots.txt','w').write(f'User-agent: *\nAllow: /\n\nSitemap: {U}/sitemap.xml\n')
print(len(urls),'pages')
