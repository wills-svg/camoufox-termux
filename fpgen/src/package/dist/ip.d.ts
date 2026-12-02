export interface ProxyConfig {
    server: string;
    username?: string;
    password?: string;
    bypass?: string;
}
export declare class ProxyHelper {
    /**
     * Parses the proxy server string.
     */
    static parseServer(server: string): {
        schema: string;
        url: string;
        port?: string;
    };
    static asString(proxy: ProxyConfig): string;
}
export declare function validIPv4(ip: string | false): boolean;
export declare function validIPv6(ip: string | false): boolean;
export declare function validateIP(ip: string): void;
export declare const DIRECT_IP_TIMEOUT_MS = 5000;
export declare const PROXIED_IP_TIMEOUT_MS = 15000;
/**
 * The exit IP of `proxy` and that IP's timezone, looked up through the proxy.
 * Throws InvalidIP when the lookup fails: a context that silently kept the
 * host's WebRTC IP and timezone behind a proxy would be a leak.
 */
export declare function proxyExitGeo(proxy: string): Promise<[string, string]>;
/**
 * This host's public IPv6 address, or null when it has none it can reach the
 * internet from. The hosts have AAAA records only, so an answer proves the route.
 */
export declare function publicIPv6(): Promise<string | null>;
/**
 * Sends a request to a public IP api.
 */
export declare function publicIP(proxy?: string): Promise<string>;
