# Login role အလိုက် Excel import

`aok` နှင့် `odoo_rest_api_gateway` တွင် role-based Excel import service ထည့်ထားသည်။ `deliapp` သည် ခွင့်ပြု import အမျိုးအစားများကို backend မှ ရယူပြီး template၊ preview နှင့် import ရလဒ်ကို ပြသသည်။ မူလ Odoo login နှင့် customer pickup workflow ကို ဆက်သုံးထားသည်။

## Role နှင့် import အမျိုးအစား

| Odoo role | Import အမျိုးအစား | Scope |
|---|---|---|
| Settings Administrator / AOK Manager | Courier accounts၊ Backoffice staff၊ Provider settings | ခွင့်ပြုထားသော logistics companies |
| Logistics Provider Admin | Courier accounts၊ Backoffice staff၊ Provider settings | မိမိ approved provider ၏ company/configuration scope |
| Logistics Operator | Courier accounts | ခွင့်ပြုထားသော logistics companies |
| Logistics Customer / customer အဖြစ် သတ်မှတ်ထားသော public buyer | Pickup items | Editable draft သာဖြစ်ပြီး submit မလုပ်မချင်း pickup record မဖန်တီး |
| Courier-only / အခြားခွင့်မရှိသော user | မရ | Server က ပိတ်ထားသည် |

Odoo user ၏ group များကို server တွင် စစ်ဆေးသည်။ App build role သို့မဟုတ် request ထဲက `role`, `user_id`, `company_id` တို့ဖြင့် permission တိုးယူ၍ မရပါ။ Role အများအပြားပါသော account တွင် server က ခွင့်ပြုထားသော operational role ကို ရွေးသတ်မှတ်သည်။ `AOK User` group တစ်ခုတည်းရှိခြင်းက staff/settings import permission မပေးပါ။

Provider admin သည် မိမိ provider နှင့် မဆိုင်သော provider code ကို workbook တွင် ထည့်၍ မရပါ။ Account update တွင် မိမိအကောင့်၊ admin/manager/customer အကောင့် သို့မဟုတ် အခြား company/provider account ကို ပြောင်းလဲ၍ မရပါ။ Update existing option မရွေးပါက ရှိပြီးသား login အတွက် validation error ပြသည်။

## App မှ အသုံးပြုနည်း

Profile တွင် **Excel Import** ကို ဖွင့်ပါ။ Backend က ခွင့်ပြုထားသော type များနှင့် company များကို ပြသည်။ Type ရွေးပြီး template ကို download လုပ်ပါ။ Data ဖြည့်ပြီး `.xlsx` သို့မဟုတ် UTF-8 `.csv` ကို upload လုပ်ပါ။

Staff/settings အတွက် **Preview** ဖြင့် စစ်ဆေးပြီး ရလဒ်ကို review လုပ်ပါ။ အတည်ပြု modal မှ import လုပ်မှ database ကို ပြောင်းလဲသည်။ File၊ type၊ company သို့မဟုတ် update option ပြောင်းပါက preview ကို ပြန်လုပ်ရမည်။ Preview အောင်မြင်ပြီးနောက်လည်း execute တွင် permission နှင့် data ကို အသစ်ပြန်စစ်သည်။

Customer သည် Pickup form တွင် provider ရွေးပြီး Excel import ကို ဖွင့်နိုင်သည်။ Import ရလဒ်ကို existing items နှင့် append လုပ်မလား၊ replace လုပ်မလား ရွေးပါ။ Receiver information ကို form ထဲတွင် ပြင်ဆင်၍ pickup address၊ date နှင့် payment defaults ကို စစ်ပါ။ Final submit သည် ရှိပြီးသား pickup API မှသာ လုပ်ဆောင်သည်။ Final price၊ wallet နှင့် receiver/address validation များကို backend က ဆက်စစ်သည်။

File သည် 5 MiB အတွင်း၊ data row သည် 1,000 အတွင်း ဖြစ်ရမည်။ `.xls` အဟောင်း၊ `.xlsm`၊ formula cells၊ malformed file နှင့် မသိသော column/sheet ကို validation စစ်သည်။ Phone နှင့် login column များကို Excel တွင် **Text** format သတ်မှတ်ပါ။ ရှေ့ဆုံး `0` ပျောက်ပြီးသား phone number ကို import က ပြန်မဖော်ထုတ်နိုင်ပါ။

Provider settings workbook တွင် ရှိပြီးသား **Provider Tariffs**, **Route Pricing**, **Provider Offices**, **Transport Rates**, **Courier Fleet** sheet များကို သုံးသည်။ Provider code နှင့် city/service/payment name များသည် Odoo configuration နှင့် ကိုက်ရမည်။ Name/ID အမှန်ကို သုံးပြီး sample placeholder ကို အစားထိုးပါ။

Staff import ရလဒ်တွင် temporary login credentials ပါနိုင်သည်။ Result ကို လုံခြုံစွာပေးပို့ပြီး user ကို password ပြောင်းစေပါ။ Credentials ကို API logs သို့မဟုတ် persistent app storage မသိမ်းပါ။

## API contract

Base path သည် `/api/v1` ဖြစ်သည်။ API response သည် `{ "success": true, "data": ... }` ပုံစံဖြစ်သည်။ Error သည် `{ "success": false, "error": { "code": ..., "message": ... } }` ပုံစံဖြစ်သည်။

| Method / route | လုပ်ဆောင်မှု |
|---|---|
| `GET /imports/capabilities` | Login role အလိုက် types၊ companies နှင့် limits |
| `GET /imports/template/{import_type}` | XLSX template ကို filename/MIME/base64 ဖြင့် ပြန်ပေး |
| `POST /imports/preview` | Batch validation၊ database mutation မကျန်သော preview |
| `POST /imports/execute` | Permission ပြန်စစ်ပြီး atomic import; customer type သည် draft data သာ |

`import_type` သည် `staff_courier`, `staff_backoffice`, `provider_settings`, `pickup_items` တစ်မျိုးဖြစ်ရမည်။

```json
{
  "import_type": "staff_courier",
  "company_id": 12,
  "filename": "couriers.xlsx",
  "file_base64": "BASE64_FILE_CONTENT",
  "update_existing": false
}
```

`company_id` သည် `capabilities.companies` မှ ရွေးရမည်။ File content သည် standard base64 string ဖြစ်သည်။ Arbitrary model name၊ sender/customer ownership သို့မဟုတ် role သတ်မှတ်ခြင်း မပါရ။ Template response တွင် `filename`, `mime_type`, `file_base64` ပါသည်။ Import response တွင် `import_type`, `mode`, `row_count`, `summary` ပါပြီး pickup draft အတွက် `items`၊ staff execute အတွက် `result_message` ပါနိုင်သည်။

`update_existing` သည် staff import အတွက်သာ ဖြစ်သည်။ Provider settings တွင် ထို field မပို့ရပါ။ Provider settings သည် selected company အတွင်း matching configuration ကို update လုပ်ပြီး မရှိပါက create လုပ်သည်။ Main/legacy company နှစ်ခုတွင် configuration ရှိပါက company တစ်ခုချင်းစီ ခွဲပြီး import လုပ်ပါ။

Provider များက shared main company ကို သုံးထားသည့်အခါ rate name၊ fleet code နှင့် route zone name တွင် provider ID namespace ထည့်ထားသည်။ မူလ unowned transport rate ကို အလိုအလျောက် overwrite မလုပ်ပါ။ ပထမဆုံး import တွင် scoped rate အသစ်ရနိုင်သဖြင့် staging တွင် အဟောင်းနှင့် အသစ်၏ active pricing ကို စစ်ပါ။

JWT login အသုံးပြုသူတွင် Odoo group permission ကို စစ်သည်။ API key အသုံးပြုသူအတွက် capabilities/template တွင် `imports_read`၊ preview/execute တွင် `imports_write` scope ထည့်ရန်လိုသည်။ API key owner ၏ role/company rule များကိုလည်း စစ်သည်။ ယခင် `/provider/couriers/import` ကို role-checked service ဖြင့် ချိတ်ထားပြီး existing client compatibility ထိန်းထားသည်။

## Staging deployment

ပေးထားသော backend update ZIP တွင် `aok/` နှင့် `odoo_rest_api_gateway/` module folder များပါသည်။ Repository တစ်ခုလုံးမဟုတ်ပါ။ မူလ `odoo19_royal_addons` checkout ထဲတွင် အဆိုပါ module နှစ်ခုကို update လုပ်ပါ။ အခြား addon များကို မဖယ်ပါနှင့်။

Production database backup ယူပြီး restore ပြန်လုပ်နိုင်မှုကို စစ်ပါ။ အရင် staging database တွင် upgrade လုပ်ပါ။ မူလ addon အမည်သည် `royal` ဖြစ်ခဲ့သော database အတွက် `aok` namespace migration ကို သီးခြား ပြင်ဆင်ရမည်။ ဤ import update သည် namespace migration မဟုတ်ပါ။

Odoo process ကို maintenance procedure အတိုင်း ရပ်ပြီး၊ မိမိ server ရှိ Python environment၊ config path နှင့် database name ကို သုံး၍ upgrade လုပ်ပါ။ ဥပမာ command ကို path အမှန်နှင့် အစားထိုးရမည်။

```bash
/path/to/odoo-bin -c /path/to/odoo.conf -d STAGING_DATABASE \
  -u aok,odoo_rest_api_gateway --stop-after-init
```

Odoo ကို ပြန်စပြီး user group၊ allowed companies နှင့် approved provider linkage များကို စစ်ပါ။ New workbook parser သည် Python standard library ကို သုံး၍ `openpyxl` ကို မဖြစ်မနေ install လုပ်ရန် မလိုပါ။ Reverse proxy request body limit သည် JSON base64 overhead ပါဝင်သဖြင့် အနည်းဆုံး 8 MiB request ကို လက်ခံနိုင်အောင် သတ်မှတ်ပါ။

Deliapp update source ကို မူလ app checkout အဖြစ် အသုံးပြုပါ။ `.env`၊ native signing credentials နှင့် production secrets မပါပါ။ မိမိ server settings ကို ဆက်သုံးပြီး dependency များ install လုပ်ပါ။ Expo SDK 54 ကို ထိန်းထားပြီး ထို SDK နှင့် ကိုက်ညီသော import dependency များ ထည့်ထားသည်။

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
```

App login တွင် `https://your-odoo.example` သို့မဟုတ် `https://your-odoo.example/api/v1` နှစ်မျိုးလုံး ရိုက်ထည့်နိုင်သည်။ Reverse-proxy subpath ကိုလည်း ထိန်းထားသည်။ Customer-only build သည် admin/provider login ကို အလိုအလျောက် ခွင့်မပေးပါ။ Role အများအပြားကို တစ် app တွင် သုံးလိုပါက မူလ `all` build configuration ကို သုံးရမည်။

Native file picker၊ sharing၊ Bluetooth နှင့် APK ကို Android device/staging တွင် စမ်းပါ။ Web preview သည် native feature စမ်းသပ်မှုကို အစားမထိုးပါ။ လက်ရှိ Expo Go သည် SDK 58 ကိုသာ ဖွင့်နိုင်၍ SDK 54 app ကို QR ဖြင့် ဖွင့်မရပါ။ Phone preview အတွက် native development build သို့မဟုတ် SDK 58 upgrade သီးခြားလိုသည်။ ဤ update တွင် APK မထုတ်ထားပါ။

## Staging acceptance checks

Admin၊ provider admin၊ operator၊ customer နှင့် courier အကောင့် တစ်ခုစီဖြင့် capabilities ကို စစ်ပါ။ Courier account ဖြင့် staff/settings endpoint ကို တိုက်ရိုက်ခေါ်ပါက ပိတ်ရမည်။ Provider A က Provider B code/company ကို import မလုပ်နိုင်ရ။

Staff workbook တွင် protected login၊ duplicate login သို့မဟုတ် invalid row ထည့်ပြီး batch ကို စမ်းပါ။ Failed execute ပြီးနောက် valid အစောပိုင်း row ၏ account/configuration မကျန်ရ။ Preview ပြီးနောက် user/configuration row count မပြောင်းရ။

Customer အတွက် append/replace import ပြီး receiver fields ပြင်ကာ manual pickup submit ကို စမ်းပါ။ Customer identity၊ payment defaults၊ wallet debit နှင့် final pricing ကို မူလ backend policy အတိုင်း စစ်ပါ။ Logout/အကောင့်ပြောင်းပြီးနောက် အကောင့်ဟောင်း၏ import permission/data မပြရ။

## ပေးပို့မှုအခြေအနေ

Source ကို repository နှစ်ခု၏ `main` branch မှ ရယူ၍ ပြင်ထားသည်။ မူလ GitHub repository နှစ်ခုသို့ push မလုပ်ထားပါ။ Production Odoo server နှင့် database ကို မပြောင်းထားပါ။ Automated test နှင့် runtime verification အသေးစိတ်ကို ပူးတွဲ handoff guide တွင် ဖော်ပြထားသည်။
