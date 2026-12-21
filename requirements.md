# Royal Deliapp လိုအပ်ချက်များ

မူလ `LaMinAung94/deliapp` Expo UI၊ navigation၊ Odoo username/password login နှင့် role-specific build gate များကို ထိန်းသိမ်းထားရမည်။ Backend သည် `LaMinAung94/odoo19_royal_addons` ရှိ `aok` နှင့် `odoo_rest_api_gateway` ဖြစ်သည်။

Login user ၏ အမှန်တကယ် Odoo group နှင့် ခွင့်ပြုထားသော company များအလိုက် Excel import အမျိုးအစားများကို backend capabilities API မှ ရယူပြသရမည်။ Client က ပေးပို့သော role/user ID ကို ယုံကြည်၍ permission မပေးရ။ ခွင့်မရှိသော direct API request နှင့် direct screen access ကို ပိတ်ရမည်။

Platform admin/AOK manager သည် staff နှင့် provider settings import ပြုလုပ်နိုင်ရမည်။ Provider admin သည် မိမိ provider ၏ staff/settings ကိုသာ import ပြုလုပ်နိုင်ရမည်။ Logistics operator သည် ခွင့်ပြု company အတွင်း courier account import ကိုသာ ပြုလုပ်နိုင်ရမည်။ Customer/public buyer logistics customer သည် pickup item data ကို import လုပ်၍ မူလ pickup form တွင် review၊ ပြင်ဆင်ပြီးမှ submit လုပ်နိုင်ရမည်။ Courier-only account သည် staff/settings import မလုပ်နိုင်ရ။

`.xlsx`/UTF-8 `.csv` နှင့် template download ကို support လုပ်ရမည်။ File size 5 MiB၊ data rows 1,000 အတွင်းသာ ခွင့်ပြုရမည်။ File format၊ column၊ numeric value၊ company scope နှင့် duplicate/unsafe account update ကို validation လုပ်ရမည်။ Full batch တစ်ခု မမှန်ပါက record အချို့သာ မကျန်စေရ။ Preview သည် database ပြောင်းလဲမှုမကျန်စေရ။ Staff/settings execute ကို reviewed preview ပြီး modal အတည်ပြုမှ လုပ်ရမည်။

Customer draft import သည် pickup/waybill record ကို အလိုအလျောက် မဖန်တီးရ။ Append/replace ရွေးချယ်ပြီး receiver data ကို မူလ form ထဲတွင် ပြင်နိုင်ရမည်။ Final pricing၊ payment default၊ wallet၊ receiver/address နှင့် ownership validation ကို ရှိပြီးသား pickup API က ဆက်လက်စစ်ဆေးရမည်။

Odoo API URL သည် server root သို့မဟုတ် `/api/v1` suffix ပါခြင်း နှစ်မျိုးလုံး support လုပ်ရမည်။ Login/refresh response wrapper ကို မှန်ကန်စွာ ကိုင်တွယ်ပြီး concurrent expired-token request များကို တစ်ကြိမ် refresh ဖြင့် ပြန်လုပ်ရမည်။ Backend row-specific error ကို generic HTTP error ထက် ဦးစားပေးပြရမည်။ Temporary password များကို log သို့မဟုတ် persistent client storage မသိမ်းရ။

Production deployment၊ user GitHub remote push၊ Odoo database upgrade နှင့် native APK build ကို ဤလုပ်ငန်းမှ အလိုအလျောက် မလုပ်ရ။ Source၊ tests နှင့် staging upgrade လမ်းညွှန်ကို ပြင်ဆင်ပေးရမည်။
