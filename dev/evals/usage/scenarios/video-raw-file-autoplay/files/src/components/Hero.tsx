type HeroProps = { title: string; video: { url: string } };

export function Hero({ title, video }: HeroProps) {
  return (
    <section className="hero">
      <video autoPlay loop muted playsInline src={video.url} />
      <h1>{title}</h1>
    </section>
  );
}
