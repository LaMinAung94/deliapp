# Royal Odoo နှင့် Deliapp — Excel import update

Login user role အလိုက် Excel import ကို backend နှင့် app နှစ်ဖက်လုံးတွင် ပြင်ထားသည်။ မူလ Deliapp UI၊ role-specific build နှင့် Odoo login ကို ထိန်းထားသည်။

## Download ဖိုင်များ

`odoo19-role-import-update.zip` တွင် `aok/` နှင့် `odoo_rest_api_gateway/` module နှစ်ခု၏ updated source၊ tests၊ template workbook များနှင့် `ROLE_BASED_EXCEL_IMPORT.md` ပါသည်။ မူလ `odoo19_royal_addons` repository ထဲသို့ module folder နှစ်ခုကို update လုပ်ရန်ဖြစ်သည်။ Repository တစ်ခုလုံးကို အစားထိုးသည့် ZIP မဟုတ်ပါ။

`deliapp-role-import-source.zip` တွင် updated Deliapp source အပြည့်အစုံ၊ dependency lockfile နှင့် tests ပါသည်။ `node_modules`, `.git`, `.env` နှင့် build output မပါပါ။ Source ကို ဖြည်ပြီး မိမိ environment settings ကို ဆက်သုံးပါ။

Source နှစ်ဖက်စလုံးမှ `ROLE_BASED_EXCEL_IMPORT.md` တွင် Odoo group သတ်မှတ်မှု၊ API payload၊ app အသုံးပြုနည်းနှင့် staging upgrade command ပါသည်။ Backend version သည် `aok 19.0.1.8.0` နှင့် `odoo_rest_api_gateway 19.0.1.3.0` ဖြစ်သည်။

## ပြင်ထားသော လုပ်ဆောင်ချက်များ

Admin/AOK manager နှင့် provider admin သည် ခွင့်ပြုထားသော company scope အတွင်း Courier/Backoffice staff နှင့် Provider configuration ကို import လုပ်နိုင်သည်။ Logistics operator သည် courier account import ကိုသာ လုပ်နိုင်သည်။ Courier-only account ကို staff/settings import ပိတ်ထားသည်။

Customer သည် selected provider အတွက် pickup Excel items ကို draft အဖြစ် preview လုပ်ပြီး မူလ form ထဲတွင် append သို့မဟုတ် replace လုပ်နိုင်သည်။ Receiver data ကို ပြင်ပြီးမှ pickup submit လုပ်ရသည်။ Import တစ်ခုတည်းဖြင့် pickup၊ waybill သို့မဟုတ် wallet transaction မဖန်တီးပါ။

Staff/settings အတွက် template download၊ file validation၊ preview နှင့် explicit confirmation ပါသည်။ Staff update option သည် default off ဖြစ်သည်။ Protected login၊ အခြား company/provider account နှင့် unauthorized workbook ကို backend က ပိတ်သည်။ Invalid batch ကို rollback လုပ်သည်။ Preview ပြီးနောက် database mutation မကျန်စေရန် savepoint သုံးထားသည်။

Odoo server root URL နှင့် `/api/v1` URL နှစ်မျိုးလုံး login လုပ်နိုင်သည်။ Canonical token-refresh endpoint/response နှင့် concurrent request handling ကို ပြင်ထားသည်။ Row-specific error ကို ပြသပြီး logout နောက်ပိုင်း token ပြန်မသိမ်းစေရန် စစ်ထားသည်။ မူလ Bluetooth module ၏ top-level native import ကြောင့် web preview ပျက်ခြင်းကိုလည်း ပြင်ထားသည်။

## စမ်းသပ်ထားသော ရလဒ်

| Check | ရလဒ် |
|---|---|
| App Vitest tests | 25 passed; မူလ Manus OAuth logout test 1 ခုသည် မူလအတိုင်း skipped |
| TypeScript `pnpm check` | Passed |
| Expo SDK 54 dependency compatibility check | Passed |
| Python workbook parser tests | 21 passed |
| Python compile၊ XML parse၊ ACL CSV shape | Passed |
| Repository `git diff --check` | Passed |
| Expo Web `/login`, `/excel-import` | HTTP 200 |
| Development Express `/api/health` | Healthy |

Odoo TransactionCase tests 13 ခုကို ထည့်ထားသည်။ Sandbox တွင် Odoo runtime/database မရှိ၍ ၎င်းတို့ကို မ run ထားပါ။ တကယ့် Odoo ORM import၊ module upgrade၊ provider pricing နှင့် account permission workflow ကို staging တွင် run ပြီး စမ်းရမည်။ Native file selection/sharing နှင့် APK ကို Android device တွင် မစမ်းရသေးပါ။

```bash
# Odoo staging config/addons_path နှင့် disposable test database ကို သုံးပါ။
/path/to/odoo-bin -c /path/to/odoo.conf -d DISPOSABLE_TEST_DATABASE \
  -u aok,odoo_rest_api_gateway --test-enable \
  --test-tags /aok:TestImportService --stop-after-init
```

Production database တွင် အထက်ပါ test command မ run ပါနှင့်။ Backend ကို staging တွင် upgrade လုပ်ပြီးမှ updated app ကို ချိတ်ပါ။

## GitHub နှင့် mobile preview

မူလ GitHub repository နှစ်ခုသို့ push မလုပ်ထားပါ။ Production Odoo server/database ကို မပြောင်းထားပါ။ App source version ကို Manus project တွင် သီးခြား သိမ်းထားသည်။

မူလ app သည် Expo SDK 54 ဖြစ်သည်။ လက်ရှိ Expo Go သည် SDK 58 ကိုသာ ဖွင့်နိုင်၍ QR phone preview မရပါ။ Web preview သည် အလုပ်လုပ်သည်။ SDK 58 upgrade ကို သီးခြားလုပ်နိုင်ပြီး ဤ update တွင် APK မထုတ်ထားပါ။

## Source baseline

- Backend: `LaMinAung94/odoo19_royal_addons`, main commit `f5403215810f9cb79600a9b6f1998556e6858afb`.
- App: `LaMinAung94/deliapp`, main commit `ff0142db500b56b97a6abb25851694d586ece779`.

Local source တွင် ပြင်ထားသော files ကို စစ်ပြီး မိမိ Git workflow အတိုင်း commit/push လုပ်နိုင်သည်။ Module နှစ်ခု၏ deployment guide နှင့် backup procedure ကို အရင် လိုက်နာပါ။
