# SEO and Meta Tags

## Contents

- `_seoMetaTags`
- `faviconMetaTags`
- `globalSeo`
- SEO Field Values
- Complete Example: SEO Head Tags

## `_seoMetaTags`

Available on every record. Returns an array of computed meta tag objects, merging the record's SEO field values with global SEO fallbacks. Image fallback is not limited to models without an explicit SEO field.

For the image tags, candidates are tried in order: the record's SEO image, the model's image-preview field, then the global SEO image. Missing or unusable uploads (for example, a PDF without image dimensions) are skipped so a later candidate can supply the tags. If none is usable, no image tags are emitted.

The model's configured image-preview field is used when present; otherwise DatoCMS selects a fallback upload field, preferring one restricted to images. It selects one field rather than searching every upload field for a usable image. For a gallery, only its first upload is considered. Render the returned `_seoMetaTags` rather than rebuilding this fallback chain in the frontend.

```graphql
query {
  blogPost(filter: { slug: { eq: "hello-world" } }) {
    title
    _seoMetaTags {
      tag
      attributes
      content
    }
  }
}
```

Each element in the array:

| Field | Type | Description |
| - | - | - |
| `tag` | `String` | HTML tag name (e.g., `"meta"`, `"title"`, `"link"`) |
| `attributes` | `MetaTagAttributes` | Key-value pairs for tag attributes (e.g., `{ "property": "og:title", "content": "Hello" }`) |
| `content` | `String` | Inner content of the tag (for elements like `<title>`) |

### Generated Tags Include

- **Title:** `title`, `og:title`, `twitter:title`
- **Description:** `description`, `og:description`, `twitter:description`
- **Image:** `og:image`, `og:image:width`, `og:image:height`, `og:image:alt`, `twitter:image`, `twitter:image:alt`
- **Index control:** `robots` with `noindex` when indexing is disabled
- **Social:** `og:locale`, `og:type` (`"website"` for singleton models, `"article"` otherwise), `og:site_name`, `twitter:site`, `twitter:card`, `article:modified_time`, `article:publisher`

The title suffix from global SEO settings is appended to the `title` tag only if the combined length is 60 characters or fewer. It is **not** appended to `og:title` or `twitter:title`.

`_seoMetaTags` also accepts a `locale` argument for multi-language projects:

```graphql
_seoMetaTags(locale: it) {
  tag
  attributes
  content
}
```

## `faviconMetaTags`

Available under `_site`. Returns favicon-related meta tags with a `variants` argument to select which types to include:

```graphql
query {
  _site {
    faviconMetaTags(variants: [icon, appleTouchIcon, msApplication]) {
      tag
      attributes
    }
  }
}
```

| Variant | Description |
| - | - |
| `icon` | Standard favicon tags |
| `appleTouchIcon` | Apple touch icon tags |
| `msApplication` | Microsoft application tile tags |

When the favicon is an SVG file, `icon` returns four PNG tags (16, 32, 96, and 192 px) followed by one tag for the SVG itself, with `type="image/svg+xml"` and `sizes="any"`. Render all of them: the PNG tags are the fallback for clients that cannot use an SVG icon. `appleTouchIcon` and `msApplication` return raster images for every favicon format.

## `globalSeo`

Available under `_site`. Returns global SEO settings:

```graphql
query {
  _site {
    globalSeo {
      siteName
      titleSuffix
      twitterAccount
      facebookPageUrl
      fallbackSeo {
        title
        description
        twitterCard
        image {
          url
          width
          height
          alt
        }
      }
    }
  }
}
```

The `_site` query also exposes `noIndex` (the project-level "prevent search engine indexing" toggle):

```graphql
query {
  _site {
    noIndex
    globalSeo { siteName }
  }
}
```

For multi-language projects, `globalSeo` accepts a `locale` argument:

```graphql
globalSeo(locale: en) {
  siteName
  titleSuffix
}
```

## SEO Field Values

When a model has an explicit SEO field, query its raw values directly:

```graphql
query {
  blogPost(filter: { slug: { eq: "hello-world" } }) {
    seo {
      title
      description
      image {
        url
      }
      twitterCard
      noIndex
    }
  }
}
```

| Field | Type | Description |
| - | - | - |
| `title` | `String` | SEO title override |
| `description` | `String` | Meta description override |
| `image` | `FileField` | Social sharing image |
| `twitterCard` | `String` | Twitter card type |
| `noIndex` | `BooleanType` | Prevent search engine indexing |

## Complete Example: SEO Head Tags

```ts
import { executeQuery } from "@datocms/cda-client";

const query = `
  query PageSeo($slug: String!) {
    page(filter: { slug: { eq: $slug } }) {
      title
      _seoMetaTags {
        tag
        attributes
        content
      }
    }
    _site {
      faviconMetaTags(variants: [icon, appleTouchIcon, msApplication]) {
        tag
        attributes
      }
      globalSeo {
        siteName
        titleSuffix
      }
    }
  }
`;

// Result: this query's shape, hand-written or generated (type-generation.md); a string query is `unknown` without it.
const data = await executeQuery<Result>(query, {
  token: process.env.DATOCMS_PUBLISHED_CONTENT_CDA_TOKEN!,
  excludeInvalid: true,
  variables: { slug: "my-page" },
});

// Combine page SEO tags with favicon tags for the <head>
const allMetaTags = [
  ...data.page._seoMetaTags,
  ...data._site.faviconMetaTags,
];

// Render tags in your framework's <head> component
```
