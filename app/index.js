const Sentry = process.env.SENTRY_URL ? require('@sentry/node') : null;

Sentry &&
  Sentry.init({
    dsn: process.env.SENTRY_URL,
    tracesSampleRate: 1.0,
  });

const ytdl = require('ytdl-core');

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const request = require('request');
const favicon = require('serve-favicon');
const path = require('path');

const PORT = process.env.PORT || 2005;

let app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(favicon(path.join(__dirname, 'assets', 'favicon.ico')));

app.get('/ping/', (req, res) => {
  res.send({ ping: 'pong' });
});

app.get('/:videoID/', (req, res) => {
  try {
    const id = (req?.params?.videoID || '').replace(/[^A-Za-z0-9_\-]/g, '');
    ytdl
      .getInfo(id)
      .then(info => {
        const formats = {};
        info.formats
          .filter(file => file.mimeType.startsWith('audio'))
          .map(file => {
            formats[file.mimeType.split(';')[0]] = file.url;
          });

        res.send({
          url: ytdl.chooseFormat(info.formats, { filter: 'audioonly' }).url,
          formats,
          author: info.videoDetails.author.name,
          title: info.videoDetails.title,
          description: info.videoDetails.description,
          images: info.player_response.videoDetails.thumbnail.thumbnails,
        });
      })
      .catch(e => {
        console.log(e);
        return res.status(400).send({
          url: '',
          author: '',
          title: '',
        });
      });
  } catch (e) {
    res.status(500).send({
      error: 'unexpected server error',
      reason: '',
    });
  }
});

app.get('/play/:url', (req, res) => {
  req.pipe(request.get(req.params.url)).pipe(res);
});

app.get('/favico.ico', (req, res) => res.sendFile('myfavico.ico'));

app.all('*', (req, res, next) =>
  res.status(400).send({
    url: '',
    author: '',
    title: '',
  })
);

Sentry && Sentry.setupExpressErrorHandler(app);

app.listen(PORT, () => console.log(`APP listening to ${PORT}!`));
