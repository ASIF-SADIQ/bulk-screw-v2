import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

export default function App() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        
        {/* 1. Meta Tags First */}
        <Meta />
        <Links />

        {/* 2. Preconnect to speed up font and CDN loading */}
        <link rel="preconnect" href="https://cdn.shopify.com/" />
        <link rel="preconnect" href="https://unpkg.com/" />

        {/* 3. The Core "Skin": Polaris CSS from CDN */}
        <link
          rel="stylesheet"
          href="https://unpkg.com/@shopify/polaris@13.0.0/build/styles.css"
        />

        {/* 4. The Typography */}
        <link
          rel="stylesheet"
          href="https://cdn.shopify.com/static/fonts/inter/v4/styles.css"
        />
      </head>
      <body>
        {/* The window where your app.tsx and app._index.tsx appear */}
        <Outlet />
        
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}