# ZEUS MINI V2

WhatsApp pair site. Sessions save into MongoDB database **zeusminiv2**. One APP ID holds **100000** sessions. After a successful link the bot sends `ZEUS_PAIR_IMAGE_URL` as an image. If that URL is empty, it sends text only.

## Run

```bash
npm install
ZEUS_MONGO_URI="mongodb+srv://USER:PASS@cluster/..." npm start
```

Open `/` to pair and `/admin` for the panel.

| Variable | Default |
|---|---|
| `ZEUS_MONGO_URI` | empty — saves to `data/sessions.json` |
| `ZEUS_PAIR_IMAGE_URL` | empty — text welcome |
| `ZEUS_ADMIN_USER` | `zeus` |
| `ZEUS_ADMIN_PASS` | `zeusminiv2` |
| `TOTAL_APP_IDS` | `10` |
| `MAX_BOTS_PER_APP` | `100000` |
| `PORT` | `3000` |

Admin login: username `zeus`, password `zeusminiv2`.

Numbers are listed per APP ID and can be filtered by country.
The worker bot must read the same database name `zeusminiv2` and the same `APP_ID`.
