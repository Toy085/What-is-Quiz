![Hackatime Badge](https://hackatime-badge.hackclub.com/U09M6CNTTML/Jeopardy)

# What Is Quiz?

*What Is Quiz* is a website based on the hit gameshow *Jeopardy*. You can create, host and play quizes all on the same website.

### HOW THIS WAS MADE

This was made with [svelte](https://svelte.dev/) for the frontend, and [socket.io](https://socket.io/) connecting the frontend with the backend.

## Images

<img width="1313" height="879" alt="image" src="https://github.com/user-attachments/assets/c69d6e65-39f8-48ae-b075-afb818c350bc" />
<img width="1210" height="821" alt="image" src="https://github.com/user-attachments/assets/d1290eee-eafc-4fa6-8901-be360031dce1" />
<img width="1210" height="821" alt="image" src="https://github.com/user-attachments/assets/23463483-6eeb-4f8b-9757-5aa186d21ab8" />
<img width="587" height="284" alt="image" src="https://github.com/user-attachments/assets/2977ec0e-0af3-4a68-8ea4-38399059173e" />

## Developing

> [!WARNING]
> The website only works when the server and client are running at the same time.

> [!NOTE]
> Remeber to create an .env file for the client and server. You can find examples in where they should be placed.

### Client

Install dependencies with `npm install` (or `pnpm install` or `yarn`)

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

### Server

```sh
cd backend
```
Install dependencies with `npm install` (or `pnpm install` or `yarn`)

```sh
npm run dev
```

## Building

To create a production version of the website:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
