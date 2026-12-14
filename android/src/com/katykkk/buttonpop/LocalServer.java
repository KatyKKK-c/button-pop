package com.katykkk.buttonpop;

import android.content.res.AssetManager;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Serves the bundled web build from assets over loopback HTTP, so the game
 * gets a normal http origin (XHR, localStorage, audio all behave).
 */
public final class LocalServer {
    private static final int FIRST_PORT = 8756;
    private static final int LAST_PORT = 8765;

    private final AssetManager assets;
    private final String root;
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private ServerSocket serverSocket;

    public LocalServer(AssetManager assets, String root) {
        this.assets = assets;
        this.root = root;
    }

    public void start() throws IOException {
        IOException last = null;
        for (int port = FIRST_PORT; port <= LAST_PORT; port++) {
            try {
                serverSocket = new ServerSocket(port, 64, InetAddress.getByName("127.0.0.1"));
                break;
            } catch (IOException e) {
                last = e;
            }
        }
        if (serverSocket == null) {
            throw last == null ? new IOException("No loopback port available") : last;
        }
        Thread accept = new Thread(new Runnable() {
            @Override
            public void run() {
                while (!serverSocket.isClosed()) {
                    try {
                        final Socket socket = serverSocket.accept();
                        pool.execute(new Runnable() {
                            @Override
                            public void run() {
                                handle(socket);
                            }
                        });
                    } catch (IOException e) {
                        break;
                    }
                }
            }
        }, "buttonpop-http");
        accept.setDaemon(true);
        accept.start();
    }

    public int getPort() {
        return serverSocket == null ? FIRST_PORT : serverSocket.getLocalPort();
    }

    public void stop() {
        try {
            if (serverSocket != null) {
                serverSocket.close();
            }
        } catch (IOException ignored) {
        }
        pool.shutdownNow();
    }

    private void handle(Socket socket) {
        try (Socket s = socket) {
            s.setSoTimeout(10000);
            String requestLine = readLine(s.getInputStream());
            if (requestLine == null) {
                return;
            }
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) {
                return;
            }
            String method = parts[0];
            boolean head = "HEAD".equals(method);
            if (!head && !"GET".equals(method)) {
                respond(s, 405, "text/plain; charset=utf-8", "Method Not Allowed".getBytes("UTF-8"), false);
                return;
            }

            String rawPath = parts[1];
            int query = rawPath.indexOf('?');
            if (query >= 0) {
                rawPath = rawPath.substring(0, query);
            }
            String path = URLDecoder.decode(rawPath.replace("+", "%2B"), "UTF-8");
            if (path.isEmpty() || "/".equals(path)) {
                path = "/index.html";
            }
            if (path.startsWith("/")) {
                path = path.substring(1);
            }
            if (path.contains("..") || path.contains("\\")) {
                respond(s, 403, "text/plain; charset=utf-8", "Forbidden".getBytes("UTF-8"), false);
                return;
            }

            String assetPath = root + "/" + path;
            byte[] data;
            try {
                data = readAsset(assetPath);
            } catch (IOException notFound) {
                try {
                    data = readAsset(assetPath + "/index.html");
                } catch (IOException alsoNotFound) {
                    respond(s, 404, "text/plain; charset=utf-8",
                            ("Not found: " + path).getBytes("UTF-8"), false);
                    return;
                }
            }
            respond(s, 200, mimeType(path), data, head);
        } catch (Exception ignored) {
        }
    }

    private byte[] readAsset(String path) throws IOException {
        try (InputStream in = new BufferedInputStream(assets.open(path))) {
            ByteArrayOutputStream out = new ByteArrayOutputStream(Math.max(8192, in.available()));
            byte[] buffer = new byte[16384];
            int read;
            while ((read = in.read(buffer)) > 0) {
                out.write(buffer, 0, read);
            }
            return out.toByteArray();
        }
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream line = new ByteArrayOutputStream();
        int b = -1;
        while ((b = in.read()) != -1) {
            if (b == '\n') {
                break;
            }
            if (b != '\r') {
                line.write(b);
            }
            if (line.size() > 8192) {
                break;
            }
        }
        if (b == -1 && line.size() == 0) {
            return null;
        }
        return line.toString("UTF-8");
    }

    private static void respond(Socket socket, int code, String type, String body, boolean head) throws IOException {
        respond(socket, code, type, body.getBytes("UTF-8"), head);
    }

    private static void respond(Socket socket, int code, String type, byte[] body, boolean head) throws IOException {
        String status;
        switch (code) {
            case 200:
                status = "200 OK";
                break;
            case 403:
                status = "403 Forbidden";
                break;
            case 404:
                status = "404 Not Found";
                break;
            case 405:
                status = "405 Method Not Allowed";
                break;
            default:
                status = code + " Error";
                break;
        }
        OutputStream out = socket.getOutputStream();
        String header = "HTTP/1.1 " + status + "\r\n"
                + "Content-Type: " + type + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Connection: close\r\n"
                + "Cache-Control: no-cache\r\n"
                + "\r\n";
        out.write(header.getBytes("UTF-8"));
        if (!head) {
            out.write(body);
        }
        out.flush();
    }

    private static String mimeType(String path) {
        String p = path.toLowerCase(Locale.US);
        if (p.endsWith(".html") || p.endsWith(".htm")) return "text/html; charset=utf-8";
        if (p.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (p.endsWith(".css")) return "text/css; charset=utf-8";
        if (p.endsWith(".json")) return "application/json; charset=utf-8";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".gif")) return "image/gif";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".ico")) return "image/x-icon";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".wav")) return "audio/wav";
        if (p.endsWith(".ogg")) return "audio/ogg";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".xml") || p.endsWith(".plist")) return "application/xml";
        if (p.endsWith(".txt")) return "text/plain; charset=utf-8";
        return "application/octet-stream";
    }
}
