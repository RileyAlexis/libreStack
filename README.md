# <img src="client/public/libreStackLogoTitle.svg" height="100">

Self-hosted server for DRM free epubs with an offline capable Progressive Web App front end that runs on any platform with no app stores required. Librestack hosts your ebooks on your hardware with no tracking, ads or stores. Think JellyFin but for books. LibreStack handles epub and cbz formats and can convert any epub or comic format to cbz. LibreStack includes the Open Dyslexic font for accessibility.

Librestack works on Windows, MacOs, iOS, Android and Linux. It is offline capable for reading away from an internet connection and will update reading progress when the connection is restored. It will sync reading progress and bookmarks across devices, tracks actual page numbers based on device layout and visually depicts the thickness of all library books. Librestack links with Open Library, WikiData and Comic Vine (account required) for getting book metadata. It scans and organizes unordered folders containing books, sorts them into series and collections and downloads meta data and book covers.

<div style="display: flex; flex-wrap: wrap; gap: 12px;">
<img src="docsSite/static/img/screen_ipad_01.png" alt="ipad image showing book covers" width="350" />
<img src="docsSite/static/img/screen_ipad_book01.png" alt="ipad view of an intro page of Pride and Prejudice in the Open Dyslexic font" width="350" />
<img src="docsSite/static/img/screen_ipad_reader_controls.png" alt="ipad view of reading controls" width="350" />
<img src="docsSite/static/img/screen_ipad_fontSize.png" alt="ipad view of font size controls with other controls hidden" width="350">
<img src="docsSite/static/img/screen_ipad_toc.png" alt="ipad view of table of contents controls" width="350" />
<img src="docsSite/static/img/screen_ipad_medium_dark_theme.png" alt="ipad view of medium dark reading theme" width="350" />
<img src="docsSite/static/img/screen_ipad_metadata.png" alt="ipad view of book meta data" width="350" />
<img src="docsSite/static/img/screen_ipad_serverSettings.png" alt="ipad view of book meta data" width="350" />

</div>

## Getting Started

Prerequisites:

- Web Server with domain name or Dynamic DNS and ssh access (instructions are for Debian/Ubuntu with Nginx)
- Certbot[https://certbot.eff.org] to set up SSL certificates for https

Install from Source

```
git clone https://github.com/RileyAlexis/libreStack
```

Install Docker Compose[https://docs.docker.com/compose/install/linux/]

```
sudo apt-get update
sudo apt-get install docker-compose-plugin
```

Create environment variables and generate JWT Key:

```
openssl rand -base64 32
```

Create env file for Docker Compose in root project folder

```
sudo nano .env
```

```
DB_PASSWORD=<database password>
JWT_KEY=<open ssl generated key>
JWT_ISSUER=librestack
JWT_AUDIENCE=librestack-users
JWT_EXPIRY_MINUTES=60
COMIC_VINE_KEY=<comic vine api key>
```

Note: If running in development these must be added to server/appSettings.Development.json along with the default connection string

Build image from source

```
docker compose build
```

Start the Application

```
docker compose up -d
```

Nginx

Create LibreStack Nginx config in /etc/nginx/sites-enabled:

```
server {
    listen 443 ssl;
    server_name [domain or IP];

    ssl_certificate /etc/letsencrypt/live/[domain or IP]/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/[domain or IP]/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

	proxy_buffering on;
	proxy_buffer_size 128k;
	proxy_buffers 4 256k;
	proxy_busy_buffers_size 256k;
    }
}

server {
    listen 80;
    server_name [domain or IP];
    return 301 https://$server_name$request_uri;
}

```

Point a browser to the server address and complete the on screen setup. First an admin user must be created. The email address is only used to add to the headers of the [Open Library API](https://openlibrary.org/developers/api)
requests since adding an email increases the rate limit from 1 to 3 requests per second.

## Create your first library.

The path must be the full disk path and LibreStack must have read permissions for that folder. The folder can be mounted from a NAS or other external storage. Write access is optional but without write
access LibreStack will be unable to add or delete books from your library (books can still be added manually to the folder and the library scan will pick them up).

## Libraries

Non-admin users can create libraries which will be created in a folder {libreStack_BasePath/{user_name}/library_name}. Admin users can add any accessible path as a library. LibreStack does not rearrange files or folders into its own structure. There is currently no limit to the number of libraries but reccomend keeping it to 5 or fewer per user.

## Add Books to Library

Books can be uploaded through the app: Manage -> Upload Book. Librestack will parse Epub, CBZ, CBR and CB7 files. If LibreStack does not have write access to the library folder upload will fail. Books can be manually added to the folder or subfolders within the library and the scan will pick them up: Library -> Scan Library. Malformed ebooks may not be picked up by the scan. For specifics on which books fail check the server logs `docker compose logs app -f` or the Parsing Errors dialog in the Server Settings screen in the app.

## Mobile App

LibreStack is a Progressive Web App and can be installed directly from the web browser.

- Android - Press Install App button and follow prompts
- iOS - Click Share icon -> More -> Add to Home Screen. Ensure Open as Web App is checked. Click Add

Librestack is offline capable but books are not automatically downloaded. Click the download icon at the bottom right of each book in order to save for offline reading. The app uses IndexDB to store books for offline reading and some devices (Apple)
may agressively limit the space available for use. Recommend only storing a small number of books in the offline storage and clearing books that are completed (click the book menu -> Remove Download).

## Book Metadata

LibreStack connects to both Open Library and Wikidata with no additional setup needed in order to download metadata for each book. Availablilty of data for a given book is spotty. Librestack will attempt to place books into a series and order if data is available. This can also be set manually on the Edit Metadata screen. Mismatches can be fixed using the Fix Mismatch dialog for each book.

For graphic novels and comic issues LibreStack can optionally connect to Comic Vine. In order to obtain an api key from comic vine connect to https://comicvine.gamespot.com/api/ and sign up for an account. Once verified Comic Vine provides an api key which must be included in the docker-compose.yaml file. This will enable accessing Comic Vine data through the Fix Mismatch dialog. Comic Vine data is not automated in the way Open Library and Wikidata are due to the search results being unpredictable due to frequently missing metadata in comic issue files.

## Tech

Librestack uses Dotnet 10 on the back end with a Postgres 17 database and a React 19 front end. Simple API documentation is available via Swagger at http://localhost:[server_port]/swagger/.

## Limitations

Librestack now uses Prose Reader[https://prose-reader.com] as the default e-reader library (epub-ts is still available but will be removed in a following update). Prose is a more up to date, maintained library with better documentation than epub-ts and allows for more robust and stable components. Prose also allows rendering of comic files and Librestack now supports these formats and will scan for and add them to the database. CBZ is supported. CBR, CB7 are not currently supported but can be opened in an external application. In case of parsing errors Librestack will attempt minimal repair of the offending file but its capabilities are limited. For more extensive repair or conversion of ebooks Calibre[https://calibre-ebook.com/download] or Sigil[https://sigil-ebook.com/sigil/download/] is recommended.

All book files must be DRM free as Librestack does not support any DRM schemes. Audio books are not supported with no plans to add support.

## Offline Capability

Librestack can function offline but some features are limited while offline. Reading progress and bookmarks will be saved in offline mode and synced with the server once a connection has been restored. In order to read books in offline mode they must first be downloaded (press the download icon on the book card). Book metadata may not be edited in offline mode nor can libraries be switched. Deleting books, marking a book as finished and modifying the series or collection contents are not allowed in offline mode.

## License

This project is open source under the AGPL v3 license. The logo and name are copyrighted by RileyAlexis and may not be reused or distributed.

### FAQ

Password Resets: Requesting a reset password code on an admin account will create a text file in server/adminResetCode.txt on the server. Use this code to reset an
admin password.
