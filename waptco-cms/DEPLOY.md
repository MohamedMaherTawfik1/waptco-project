# Deploy FE — static export على cPanel

الـ FE أصلاً `output: "export"` → مفيش Node App للفرونت.  
ارفع محتويات `out/` على **document root** بتاع:

`https://cms.waptco.com.sa`

(ده نفس أصل `FRONTEND_ORIGINS` في الـ BE.)

## 1) Build + archive (Docker زي اللوكال)

```bash
docker compose --profile tools run --rm npm run build:deploy
```

يقرأ `.env.cpanel` ويبني بـ:

`NEXT_PUBLIC_API_URL=https://api.waptco.com.sa/api/v1/admin`

الناتج: `waptco-fe-deploy.tar.gz` (محتوى `out/` + `.htaccess`)

## 2) ارفع على الصب دومين

1. cPanel → **Domains / Subdomains** → جيب مسار المجلد بتاع `cms.waptco.com.sa`
2. ارفع وفك الـ archive **جوّه document root** (الملفات تبقى في الجذر مش في فولدر `out`):

```bash
cd ~/public_html/waptcodash   # غيّر للمسار الحقيقي
tar -xzf waptco-fe-deploy.tar.gz
```

بعد الفك لازم تشوف: `index.html` + مجلدات الصفحات + `.htaccess`

**ما تحتاجش:** Node App / NPM Install / `node_modules`

## 3) تأكد الـ BE جاهز للكوكيز/CORS

في `.env` بتاع الـ API:

```env
FRONTEND_ORIGINS=https://cms.waptco.com.sa
APP_URL=https://api.waptco.com.sa
COOKIE_SECURE=true
COOKIE_SAME_SITE=lax
COOKIE_PARTITIONED=false
```

Restart الـ API بعد أي تغيير.

الـ FE (بعد الرفع):

- Dashboard: `https://cms.waptco.com.sa/`
- Login: `https://cms.waptco.com.sa/login/`
