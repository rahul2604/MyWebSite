import RunwayLoader from '@/components/ui/runway-loader';

/** Development demo (dev/demo.html): the loader on a loop, as supplied. The site itself runs it once. */
export default function RunwayLoaderDemo() {
  return (
    <div className="h-[60vh] w-full">
      <RunwayLoader loop theme="dark" title="Rahul Mehra" />
    </div>
  );
}
