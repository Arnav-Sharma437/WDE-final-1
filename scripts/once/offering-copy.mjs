// Categories and short copy for every individual offering (client brief, 23 Nov 2026: each offering needs a clear
// name, a short explanation and its deliverables or scope). Written from the client's service content; DRAFT copy
// for the studio to review. Read by gen-offerings.mjs. [category title, intro, [[offering label, description, includes]]]
export const COPY = {
  branding: [
    ['Strategy & positioning', 'The thinking a brand is built on.', [
      ['Brand strategy', 'Defines who the brand serves, what it stands for and how it competes.', ['Audience and competitor review', 'Positioning statement and purpose', 'Strategic direction document']],
      ['Brand positioning', 'Sharpens where the brand sits in its market and why it is chosen.', ['Market and competitor mapping', 'Positioning statement', 'Proof points']],
      ['Brand naming', 'A distinctive, ownable name for a new brand, product or range.', ['Naming territories', 'Shortlist with rationale', 'Initial availability checks']],
      ['Brand voice', 'How the brand sounds, written down so every message is consistent.', ['Tone of voice principles', 'Do and don’t examples', 'Vocabulary guide']],
      ['Brand messaging', 'The key messages that explain the brand clearly to each audience.', ['Messaging framework', 'Key messages by audience', 'Taglines and boilerplate']],
    ]],
    ['Identity & design', 'The visual system people recognise.', [
      ['Visual identity', 'Logo, colour, typography and graphic language as one system.', ['Logo suite', 'Colour palette', 'Typography system']],
      ['Complete brand identity', 'The full identity from strategy to rollout, delivered together.', ['Strategy and positioning', 'Visual identity system', 'Guidelines and applications']],
      ['Brand patterns', 'Bespoke patterns and graphic devices that extend the identity.', ['Pattern designs', 'Usage examples', 'Master artwork files']],
      ['Brand applications', 'The identity applied to the items your brand uses every day.', ['Application designs', 'Print or digital ready files']],
      ['Digital branding', 'The identity adapted for websites, social media and digital channels.', ['Digital asset set', 'Social profile assets', 'Digital usage guidance']],
    ]],
    ['Guidelines & brand books', 'Everything your team needs to use the brand well.', [
      ['Brand guidelines', 'Clear rules for using the logo, colours, type and imagery.', ['Logo usage and clear space', 'Colour and typography rules', 'Do and don’t examples']],
      ['Complete brand book', 'A designed brand book covering the brand’s story, identity and use.', ['Brand story and values', 'Full identity guidelines', 'Applications and examples']],
    ]],
    ['Evolution & direction', 'For brands that are growing or changing.', [
      ['Rebranding', 'A new identity for a brand that has outgrown its current one.', ['Brand audit', 'New identity system', 'Transition plan']],
      ['Brand refresh', 'An update that modernises the identity while keeping its recognition.', ['Identity review', 'Refined logo, colour and type', 'Updated guidelines']],
      ['Creative direction', 'Senior creative guidance for campaigns, content or brand projects.', ['Direction sessions', 'Creative feedback and approvals']],
    ]],
  ],
  'logo-design': [
    ['Logo design', 'A mark with a reason behind every line.', [
      ['Logo design', 'A distinctive primary logo developed from concept routes to final artwork.', ['Concept routes', 'Refinement of the chosen route', 'Master files: SVG, PDF, EPS and PNG']],
    ]],
    ['Logo extensions', 'Make the logo work everywhere it appears.', [
      ['Logo variations', 'Additional versions of an existing logo for different uses.', ['Stacked, horizontal or icon version', 'Colour, mono and reversed files']],
      ['Logo systems', 'A complete set of related marks with rules for using them together.', ['Primary and secondary marks', 'Icon and submark', 'Usage sheet with clear space and sizes']],
    ]],
  ],
  'packaging-design': [
    ['Packaging design', 'Packaging people reach for.', [
      ['Product packaging', 'Packaging design for a single product, from concept to print ready artwork.', ['Concept designs', 'Artwork on your supplier’s dieline', 'Print ready files']],
      ['Box design', 'Artwork for every panel of a box.', ['Panel layouts', 'Artwork on the supplied dieline', 'Print ready PDF']],
      ['Carton design', 'Artwork for folding cartons and retail packs.', ['Panel layouts', 'Artwork on the supplied dieline', 'Print ready PDF']],
      ['Sleeve design', 'Artwork for a sleeve or wrap around existing packaging.', ['Sleeve artwork', 'Print ready PDF']],
      ['Packaging systems', 'A consistent design system across a whole product range.', ['Range architecture', 'Design system for variants', 'Master templates']],
    ]],
    ['Labels & stickers', 'For bottles, jars, pouches and products.', [
      ['Label design', 'A label designed to your container and print specification.', ['Label artwork', 'Set to the supplied size and shape', 'Print ready PDF']],
      ['Sticker design', 'Stickers and seals for packaging, products and promotions.', ['Sticker artwork', 'Print ready PDF']],
    ]],
    ['Artwork & presentation', 'Production files and previews.', [
      ['Dieline artwork application', 'Your approved design applied accurately to a supplier’s dieline.', ['Artwork on dieline', 'Bleed and finish notes', 'Print ready PDF']],
      ['SKU adaptations', 'An approved design adapted for another flavour, size or variant.', ['Adapted artwork', 'Print ready PDF']],
      ['Packaging mockups', 'Photoreal 3D renders of your packaging for presentations and selling.', ['Rendered views', 'High resolution images']],
    ]],
  ],
  'marketing-collaterals-print': [
    ['Stationery', 'The essentials of a professional brand.', [
      ['Business cards', 'Business card design, front and back.', ['Card design', 'Print ready PDF']],
      ['Letterheads', 'A branded letterhead for print and digital use.', ['Letterhead design', 'Print ready PDF and editable template']],
      ['Envelopes', 'Branded envelope designs in standard sizes.', ['Envelope design', 'Print ready PDF']],
    ]],
    ['Brochures & documents', 'Pages worth turning.', [
      ['Brochures', 'Brochure design and layout, priced per page.', ['Layout and typesetting', 'Print ready PDF with bleed']],
      ['Catalogues', 'Product catalogue design, priced per page.', ['Page layouts', 'Product page templates', 'Print ready PDF']],
      ['Company profiles', 'A company profile that presents your business with confidence.', ['Layout and typesetting', 'Print and digital PDF']],
      ['Menus', 'Menu design for restaurants, cafés and events, priced per page.', ['Menu layout', 'Print ready PDF']],
    ]],
    ['Promotional print', 'Print that gets noticed.', [
      ['Flyers', 'Flyer and leaflet design.', ['Flyer design', 'Print ready PDF']],
      ['Posters', 'Poster design in the size you need.', ['Poster design', 'Print ready PDF']],
      ['Banners', 'Banner design for events, shops and displays.', ['Banner design', 'Print ready PDF']],
      ['Standees', 'Roll-up and pull-up standee design.', ['Standee design', 'Print ready PDF']],
      ['Invitations', 'Invitation design for events and launches.', ['Invitation design', 'Print ready PDF']],
      ['Signage', 'Sign designs for premises, wayfinding and displays.', ['Sign design', 'Production ready files']],
    ]],
    ['Print production', 'Ready for your printer.', [
      ['Print ready artwork', 'Existing artwork adapted to another size or format for print.', ['Adapted artwork', 'Bleed, colour and finish checks', 'Print ready PDF']],
    ]],
  ],
  'graphic-creative-design': [
    ['Presentations', 'Decks that win the room.', [
      ['Client pitch decks', 'Pitch deck design, priced per slide.', ['Slide design', 'Charts and visual storytelling', 'Editable file and PDF']],
      ['Corporate presentations', 'Company and investor presentations, priced per slide.', ['Slide design', 'Editable file and PDF']],
      ['Presentation templates', 'A branded master template your team can reuse.', ['Master slides and layouts', 'Editable template']],
    ]],
    ['Visual communication', 'Clear ideas, well designed.', [
      ['Infographics', 'Complex information turned into a clear visual.', ['Infographic design', 'Digital and print files']],
      ['Communication design', 'Designed internal and external communications.', ['Layout and design', 'Final files for print or digital']],
      ['Event branding', 'A visual identity for an event, applied to its key materials.', ['Event identity', 'Key event materials']],
    ]],
  ],
  'social-media-marketing': [
    ['Strategy & management', 'Always on, always on brand.', [
      ['Social media strategy', 'A plan for which platforms, content and goals will grow your audience.', ['Audience and platform review', 'Content pillars', 'Goals and measures']],
      ['Social media management', 'Monthly management of your social channels.', ['Planning and publishing', 'Community management', 'Monthly report']],
      ['Monthly content calendars', 'A planned calendar of posts for each month.', ['Monthly calendar', 'Post topics and captions']],
      ['Influencer collaborations', 'Finding and coordinating influencer partnerships.', ['Shortlist of creators', 'Brief and coordination']],
    ]],
    ['Content', 'Designed for the feed.', [
      ['Content creation', 'Designed social posts, written and ready to publish.', ['Post design', 'Captions']],
      ['Social media graphics', 'Individual graphics for posts, stories and adverts.', ['Graphic design', 'Sized for each platform']],
      ['Social media template kit', 'Editable branded templates for your own posting.', ['Branded templates', 'Editable files']],
    ]],
  ],
  'digital-marketing-seo': [
    ['Search engine optimisation', 'Be found by the people already looking.', [
      ['SEO audits', 'A full review of how your website performs in search.', ['Technical and content audit', 'Prioritised recommendations']],
      ['Keyword research', 'The search terms your customers use, and where you can win.', ['Keyword list with volumes', 'Opportunity mapping']],
      ['On page SEO', 'Search optimisation of individual pages, priced per page.', ['Titles and meta descriptions', 'Headings and content improvements']],
      ['Technical SEO', 'Fixes to the technical issues that hold a website back in search.', ['Technical audit', 'Fixes or a developer brief']],
      ['SEO optimisation', 'Ongoing monthly SEO work to grow your search traffic.', ['Monthly optimisation', 'Monthly report']],
    ]],
    ['Content & analytics', 'Measure what matters.', [
      ['Content strategy', 'A plan for the content that attracts and converts your audience.', ['Content plan', 'Topic and keyword map']],
      ['Analytics and reporting', 'Monthly performance reporting with clear insights.', ['Analytics setup review', 'Monthly report']],
    ]],
    ['Paid media', 'Advertising that earns its budget.', [
      ['Paid advertising', 'Monthly management of your search and social advertising. Media spend is separate.', ['Campaign setup and management', 'Monthly report']],
      ['Digital campaign management', 'Planning and running a digital campaign across channels.', ['Campaign plan', 'Management and reporting']],
    ]],
  ],
  'website-design-development': [
    ['Design', 'Your best salesperson, open all hours.', [
      ['Website design', 'Custom page design for desktop and mobile, priced per page.', ['Page design', 'Responsive layouts']],
      ['UX/UI design', 'User experience and interface design, priced per screen.', ['Wireframes', 'Interface design']],
      ['Website redesign', 'A redesign of existing pages, priced per page.', ['Page review', 'Redesigned layouts']],
    ]],
    ['Build', 'Built to perform.', [
      ['Website development', 'Responsive development of designed pages, priced per page.', ['Responsive build', 'Content management setup']],
      ['Landing pages', 'A focused landing page designed and built to convert.', ['Design and build', 'Contact or lead form', 'Basic on page SEO']],
      ['Ecommerce websites', 'An online shop, scoped by the size of your catalogue.', ['Store design and build', 'Payments and shipping setup', 'Products loaded to the chosen scope']],
    ]],
  ],
  'advertising-campaigns': [
    ['Campaign creative', 'One idea, everywhere at once.', [
      ['Campaign key visuals', 'The central visual that defines a campaign.', ['Key visual concept', 'Master artwork']],
      ['Advertising creatives', 'Individual adverts for print, digital or social.', ['Advert design', 'Final files']],
      ['Digital banners', 'Display banners in standard web sizes, priced per size.', ['Banner design', 'Web ready files']],
    ]],
    ['Campaigns', 'From idea to every channel.', [
      ['Multichannel advertising', 'A campaign planned and designed across several channels.', ['Campaign concept', 'Channel adaptations']],
      ['Digital and social advertising', 'A campaign designed for digital and social platforms.', ['Campaign concept', 'Digital and social assets']],
      ['Experiential campaigns', 'Campaigns built around events and live brand experiences.', ['Concept and creative', 'Event and activation materials']],
      ['Cause marketing campaigns', 'Campaigns that connect your brand with a cause.', ['Campaign concept', 'Creative assets']],
    ]],
  ],
}
