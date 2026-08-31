import Footer from "../components/Footer";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold text-ink">{title}</h2>
      <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-gray-700">{children}</div>
    </section>
  );
}

export default function About() {
  return (
    <div>
      <article className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight text-ink">About this project</h1>
        <p className="mt-3 text-lg text-gray-600">
          We use machine learning on public satellite imagery to build an open, global map of
          livestock farming facilities — and we publish every prediction so it can be explored and
          scrutinised.
        </p>

        <Section title="Why we built it">
          <p>
            Where animals are farmed, at what scale, and under what conditions is poorly documented
            in much of the world. Ground surveys are slow and uneven. A satellite-derived map can
            offer researchers, journalists, and NGOs a consistent, transparent starting point for
            understanding the footprint of industrial animal agriculture — including its
            environmental and public-health implications.
          </p>
        </Section>

        <Section title="How it works">
          <p>
            We start from candidate locations (clusters of buildings with farm-like geometry), then
            fetch a small image patch of <strong>Sentinel-2</strong> satellite imagery (~10&nbsp;m
            per pixel) around each one. A <strong>ResNet-50</strong> convolutional neural network,
            trained on thousands of verified examples, classifies each patch and outputs a
            confidence score. We run the model across candidates in 100+ countries and publish the
            scored results.
          </p>
          <p>
            Confidence is bucketed into tiers — <em>high</em> (≥0.90), <em>medium</em> (≥0.70),{" "}
            <em>low</em> (≥0.40) and <em>very low</em> (&lt;0.40) — which you can filter by on the map.
          </p>
        </Section>

        <Section title="Data sources">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Imagery:</strong> ESA Copernicus Sentinel-2 (optical, 10&nbsp;m).</li>
            <li><strong>Training labels:</strong> verified farm locations plus negative examples (warehouses, industrial and other non-farm structures).</li>
            <li><strong>Candidate locations:</strong> building-density clusters derived from open building footprint datasets.</li>
            <li><strong>Basemaps:</strong> CARTO (streets) and Esri World Imagery (satellite); per-site links open Google Maps.</li>
          </ul>
        </Section>

        <Section title="What the classes mean">
          <p>
            Depending on the release, predictions are either <strong>binary</strong> (farm vs.
            not-farm) or <strong>multiclass</strong>, distinguishing poultry (meat / eggs), pigs,
            cattle, and other facility types. Each release page documents which taxonomy it uses,
            and the map legend reflects it.
          </p>
        </Section>

        <Section title="Limitations">
          <ul className="list-disc space-y-1 pl-5">
            <li>These are <strong>model predictions, not verified facts.</strong> Expect both false positives and missed facilities.</li>
            <li>Accuracy varies by region — the per-country tables show where the model is strong or weak. Most countries are inference-only with little or no ground truth.</li>
            <li>Imagery may be months old; recently built or demolished sites can be wrong.</li>
            <li>A point marks an approximate centroid, not a precise property boundary or ownership.</li>
          </ul>
        </Section>

        <Section title="Responsible use">
          <p>
            Please treat this map as a research aid, not as evidence about any specific property or
            operator. Do not use it to target individuals. If you build on this data, cite it as
            model-generated and link back so others can assess its provenance.
          </p>
        </Section>

        <Section title="Credits">
          <p>
            Built on the open <code className="rounded bg-gray-100 px-1">farm-mapping</code> research
            pipeline. Imagery © ESA / Copernicus, Esri, Maxar. Map rendering by MapLibre GL; basemap
            tiles © OpenStreetMap contributors &amp; CARTO.
          </p>
        </Section>
      </article>
      <Footer />
    </div>
  );
}
