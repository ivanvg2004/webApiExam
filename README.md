# web-apis-exam

A web app to see breeds and images of [dogs](https://docs.thedogapi.com/docs/intro) or [cats](https://docs.thecatapi.com/docs/intro).

## Setup

Get an API key at [TheDogAPI](https://www.thedogapi.com/signup) or [TheCatAPI](https://www.thecatapi.com/signup).

Put your API key in the [`.env`](.env):

```bash
echo "VITE_API_KEY=your_api_key" > .env
```

Then you can import it in the client code with:

```js
console.log(import.meta.env.VITE_API_KEY);
```

## Developing

Run the dev server:

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

## Developing with Docker

Build the app image and run the dev server:

```bash
docker compose up
```

Open http://localhost:5173 in your browser.

Run the dev server and watch for changes (hot reload the app):

```bash
docker compose watch
```
