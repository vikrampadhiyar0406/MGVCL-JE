# Electrical Work Monitor — Setup Guide (ગુજરાતી)

આ પ્રોજેક્ટ HTML + CSS + JavaScript + Supabase પર બનેલો starter website છે.
GitHub Pages પર website live થશે અને Supabase માં data save થશે.

## આ પેકેજમાં શું છે?
- `index.html` — વેબ પેજ
- `style.css` — ડિઝાઇન અને mobile layout
- `app.js` — Login, complaint, daily work અને history નું logic
- `supabase_setup.sql` — Database અને access rules બનાવવા માટે SQL

## ભાગ 1 — Supabase માં Database બનાવો

1. https://supabase.com ખોલો અને Sign up / Login કરો.
2. **New project** પસંદ કરો.
3. Organization પસંદ કરો, Project name `electrical-work-monitor` રાખો.
4. Database password બનાવો અને સુરક્ષિત જગ્યાએ સાચવો. Region માં India નજીકનો ઉપલબ્ધ region પસંદ કરો.
5. Project તૈયાર થાય ત્યાં સુધી રાહ જુઓ.
6. ડાબી બાજુ **SQL Editor** ખોલો.
7. `supabase_setup.sql` ફાઇલ ખોલીને આખો code Copy કરો.
8. Supabase SQL Editor માં Paste કરીને **Run** દબાવો.
9. Table Editor માં `complaints`, `daily_tasks`, `complaint_history` tables દેખાય છે તેની ખાતરી કરો.

## ભાગ 2 — ત્રણ Login account બનાવો

1. Supabase માં **Authentication → Users** ખોલો.
2. **Add user → Create new user** પસંદ કરો.
3. પ્રથમ વ્યક્તિનો email અને મજબૂત password દાખલ કરો.
4. બાકીની બે વ્યક્તિ માટે પણ આ જ રીતે user બનાવો.
5. ત્રણેયને તેમનો login email/password સુરક્ષિત રીતે આપો.

આ શરૂઆતના version માં ત્રણેય logged-in users બધો data જોઈ અને edit કરી શકે છે. કોઈને પણ account વગર data access નથી. પછી જરૂર પડે તો Admin / Operator / Viewer જેવા અલગ roles ઉમેરી શકીએ.

## ભાગ 3 — Website ને Supabase સાથે જોડો

1. Supabase Project માં **Project Settings → API** (કેટલાક UI માં API Keys) ખોલો.
2. Project URL Copy કરો.
3. `anon` / `publishable` public key Copy કરો.
4. `app.js` ફાઇલ VS Code અથવા Notepad માં ખોલો.
5. આ બે લાઇન શોધો:

   `const SUPABASE_URL = "PASTE_YOUR_SUPABASE_PROJECT_URL";`

   `const SUPABASE_ANON_KEY = "PASTE_YOUR_SUPABASE_ANON_KEY";`

6. Quotes ની અંદર તમારા Project URL અને publishable/anon key મૂકો.
7. File Save કરો.

**ખાસ સુરક્ષા:** `service_role` અથવા `secret` key ક્યારેય `app.js`, GitHub કે કોઈ browser code માં ન મૂકશો. માત્ર publishable/anon key વાપરો. Database પર RLS policies SQL દ્વારા ચાલુ છે.

## ભાગ 4 — કમ્પ્યુટર પર ટેસ્ટ કરો

સરળ રીત:
1. ચારેય ફાઇલો એક જ folder માં રાખો.
2. VS Code માં folder ખોલો.
3. VS Code માં Live Server extension install કરો.
4. `index.html` પર right-click → **Open with Live Server**.
5. Supabase માં બનાવેલા user email/password થી login કરો.
6. નવી ફરિયાદ ઉમેરો, પછી બીજી વ્યક્તિના account થી પણ login કરીને data દેખાય છે કે નહીં ચકાસો.

કેટલાક browser માં file ને સીધું double-click કરવાથી module import અટકી શકે છે; તેથી Live Server વાપરો.

## ભાગ 5 — GitHub પર મૂકો અને Live કરો

1. https://github.com પર account બનાવો / Login કરો.
2. **New repository** પર click કરો.
3. Repository name `electrical-work-monitor` લખો.
4. Public અથવા Private પસંદ કરો અને **Create repository** કરો.
5. **Add file → Upload files** પર click કરો.
6. `index.html`, `style.css`, `app.js` ત્રણેય upload કરો. (README પણ upload કરી શકો.)
7. **Commit changes** દબાવો.
8. Repository માં **Settings → Pages** ખોલો.
9. Build and deployment માં **Deploy from a branch** પસંદ કરો.
10. Branch `main`, folder `/ (root)` પસંદ કરો અને **Save** કરો.
11. થોડી મિનિટમાં GitHub Pages URL મળશે, સામાન્ય રીતે:
    `https://YOUR-USERNAME.github.io/electrical-work-monitor/`
12. એ URL ત્રણેય વ્યક્તિના mobile / computer માં ખોલો.

## રોજિંદા ઉપયોગની રીત

- **Complaints → નવી ફરિયાદ:** ગ્રાહકની અરજી દાખલ કરો.
- **Forward to / Line Staff:** કયા લાઇન સ્ટાફને મોકલી તે લખો.
- **Stage અને Status:** કામ કયા તબક્કે છે તે અપડેટ કરો.
- **Remarks / Update:** ફોન પર મળેલી માહિતી અથવા સ્થળની પ્રગતિ લખો.
- **Closed:** કામ પૂરું થાય ત્યારે Status `Closed` કરો.
- **Daily Work:** રોજનું કામ અને જવાબદાર વ્યક્તિ નોંધો.
- **Update History:** ફરિયાદના status/stage/assignment માં થયેલા ફેરફારનો રેકોર્ડ જુઓ.

## મહત્વની મર્યાદા અને આગળના સુધારા

આ પહેલું starter version છે. તેમાં:
- ત્રણેય user માટે shared access છે.
- ફરિયાદો અને daily tasks add/edit થાય છે.
- Complaint update history automatic save થાય છે.
- Delete feature નથી, જેથી ભૂલથી રેકોર્ડ ડિલીટ ન થાય.
- Live real-time push update હજી ચાલુ નથી; બીજા user એ નવી માહિતી જોવા page refresh અથવા tab બદલવો પડશે.

આગળના version માં role-based access, Excel export, photo/document attachment, due-date alert, WhatsApp/email notification, Gujarati complaint print format અને live auto-refresh ઉમેરી શકાય.

## કામ શરૂ કરતાં પહેલાં
વાસ્તવિક ગ્રાહકનો Consumer No., ફોન નંબર કે વ્યક્તિગત માહિતી રાખતા પહેલાં તમારી સંસ્થાની મંજૂરી અને data-retention/security નિયમો ચકાસો. GitHub repository માં માત્ર website code રાખો; customer data Supabase માં જ રહે.
