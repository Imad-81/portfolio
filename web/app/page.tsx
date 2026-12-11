import { ClientShell } from "@/src/components/shell/ClientShell";
import { Act1Hero } from "@/src/sections/act1-hero/Act1Hero";
import { Act2Lifecycle } from "@/src/sections/act2-lifecycle/Act2Lifecycle";
import { Act3Projects } from "@/src/sections/act3-projects/Act3Projects";
import { Act4Depth } from "@/src/sections/act4-depth/Act4Depth";
import { Act5Partners } from "@/src/sections/act5-partners/Act5Partners";
import { Act6Footer } from "@/src/sections/act6-footer/Act6Footer";

export default function HomePage() {
  return (
    <ClientShell>
      <Act1Hero />
      <Act2Lifecycle />
      <Act3Projects />
      <Act4Depth />
      <Act5Partners />
      <Act6Footer />
    </ClientShell>
  );
}
