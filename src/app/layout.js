import './globals.css'
import StyledComponentsRegistry from '@/components/StyledComponentsRegistry'

export const metadata = {
    title: 'WebKata',
    description: 'Play against KataGo on mobile web',
    manifest: '/manifest.json',
    icons: {
        icon: '/webKata.ico',
    },
}

export const viewport = {
    width: 560,
    initialScale: 1,
    maximumScale: 1,
}

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                            (function() {
                                var ww = window.screen.width;
                                var cw = 560;
                                var ratio = ww / cw;
                                var meta = document.querySelector('meta[name=viewport]');
                                if (meta && ww < cw) meta.setAttribute('content', 'width=560, maximum-scale=1, initial-scale=' + ratio);
                            })();
                        `,
                    }}
                />
            </head>
            <body>
                <StyledComponentsRegistry>{children}</StyledComponentsRegistry>
            </body>
        </html>
    )
}
