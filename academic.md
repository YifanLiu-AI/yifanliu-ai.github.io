---
layout: academic-homepage
permalink: /academic/
---
<section id="about" aria-labelledby="name">
  <h1 id="name">Yifan Liu</h1>
  <p>I'm a B.Eng. student in the School of Mechanical and Automotive Engineering at <a href="{{ site.affiliation_link }}">South China University of Technology</a>, with an expected graduation date of June 2028.</p>
  <p>My research focuses on <strong>bimanual and dexterous manipulation</strong>.</p>
</section>

<section aria-labelledby="news">
  <h2 id="news">News</h2>
  <ul class="news-list">
    {% for item in site.data.news %}
    <li>
      <time datetime="{{ item.date | replace: '.', '-' }}">{{ item.date | date: "%b %Y" }}</time>
      <span>{{ item.text }}</span>
    </li>
    {% endfor %}
  </ul>
</section>

<section aria-labelledby="experience">
  <h2 id="experience">Research Experience</h2>
  <div class="experience-list">
    {% for item in site.data.experience %}
    <article class="experience-entry">
      <img src="{{ item.logo | relative_url }}" alt="{{ item.institution_name | escape }}" width="{{ item.logo_width }}" height="{{ item.logo_height }}" loading="lazy">
      <div>
        <h3>{{ item.lab | escape }}</h3>
        <p>{{ item.relationship | escape }}: <a href="{{ item.advisor_url }}">{{ item.advisor | escape }}</a></p>
      </div>
      <span class="experience-date">{{ item.period | escape }}</span>
    </article>
    {% endfor %}
  </div>
</section>

<section aria-labelledby="projects">
  <h2 id="projects">Projects</h2>
  <div class="project-list">
    {% for project in site.data.projects %}
    <article class="project project--{{ project.id }}" id="project-{{ project.id }}" aria-labelledby="project-title-{{ project.id }}">
      <figure class="project-media">
        <div class="media-frame">
          {% if project.animated_preview %}
          <picture><source media="(prefers-reduced-motion: reduce)" srcset="{{ project.poster | relative_url }}"><img src="{{ project.animated_preview | relative_url }}" alt="{{ project.media_alt | escape }}" data-original-video="{{ project.media_src | relative_url }}" data-poster="{{ project.poster | relative_url }}" width="480" height="270" loading="lazy" decoding="async"></picture>
          {% elsif project.media_type == 'video' %}
          <video src="{{ project.media_src | relative_url }}" aria-label="{{ project.media_alt | escape }}" controls muted loop playsinline preload="none" poster="{{ project.poster | relative_url }}" width="960" height="540"></video>
          {% else %}
          <img src="{{ project.media_src | relative_url }}" alt="{{ project.media_alt | escape }}" width="1005" height="369" loading="lazy" decoding="async">
          {% endif %}
        </div>
        <figcaption><button type="button" class="expand-media" data-project="{{ project.id }}" aria-label="Expand {{ project.title | escape }}" hidden>Expand preview</button></figcaption>
        <p class="media-error" hidden>Video unavailable. <a href="{{ project.media_src | relative_url }}">Open video</a></p>
      </figure>
      <div>
        <h3 id="project-title-{{ project.id }}">{{ project.title | escape }}</h3>
        <div class="project-info">
          <p class="project-meta">{{ project.meta | escape }}</p>
          {% if project.authors != '' %}<p class="authors">{{ project.authors | escape | replace: "Yifan Liu", "<strong>Yifan Liu</strong>" | replace: "*", '<sup title="Equal contribution">*</sup>' }}</p>{% endif %}
          <p>{{ project.summary | escape }}</p>
          <p class="project-links">{% if project.url != '' %}<a href="{{ project.url }}">Challenge website</a>{% endif %}<a href="{{ project.code_url }}">{{ project.code_label }}</a>{% if project.checkpoint_url != '' %}<a href="{{ project.checkpoint_url }}">Checkpoints</a>{% endif %}</p>
        </div>
      </div>
    </article>
    {% endfor %}
  </div>
</section>
