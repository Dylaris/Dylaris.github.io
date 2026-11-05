## URI

> **Reference:** A Uniform Resource Identifier (URI) is a string that identifies an abstract or physical resource on the internet. It gives resources a common way to be named and addressed.

In simple terms, a URI is something that identifies a resource online.

## URL

> **Reference:** A Uniform Resource Locator (URL) is the address of a resource on the internet. You can think of it as the street address of a web page.

A URL is a web address. It tells you where a resource is and how to find it. Because it identifies a resource, a URL is also a URI.

A URL usually looks like this: `[protocol]://[server address]:[port][UNIX resource path]?[query]`.

Take `https://example.com/src/foo.html?name=jack&age=10` as an example:

- `https`: uses the HTTPS protocol.
- `example.com`: the server address.
- `/src/foo.html`: the UNIX path to the `foo.html` file on the server.
- `name=jack&age=10`: the query string, stored as `key=value` pairs.

## URN

> **Reference:** A Uniform Resource Name (URN) identifies a resource by a persistent name that does not depend on its location.

A URL identifies a resource by its path. A URN identifies it by its name. For that reason, a URN is also a URI.

A URN usually looks like this: `urn:<NID>:<NSS>`.

Take `urn:isbn:0451450523` as an example:

- `urn`: the fixed prefix.
- `isbn`: the namespace identifier (NID).
- `0451450523`: the namespace-specific string (NSS). The NID determines the format of the NSS.

## How they fit together

URI is the general idea of identifying a resource. URL and URN are different ways to do that: a URL tells you where to find a resource, while a URN gives it a lasting name.

## References

1. [Uniform Resource Identifier](https://wikipedia-proxy.unhub.dpdns.org/wiki/%E7%B5%B1%E4%B8%80%E8%B3%87%E6%BA%90%E6%A8%99%E8%AA%8C%E7%AC%A6)
2. [Uniform Resource Locator](https://wikipedia-proxy.unhub.dpdns.org/w/index.php?search=url&title=Special%3ASearch)
3. [Uniform Resource Name](https://wikipedia-proxy.unhub.dpdns.org/wiki/%E7%BB%9F%E4%B8%80%E8%B5%84%E6%BA%90%E5%90%8D%E7%A7%B0)
