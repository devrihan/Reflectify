import Helplines from './Helplines';

export default function Help() {
  return (
    <div className="page py-14">
      <h1 className="title max-w-4xl">Talk to a real person now</h1>
      <p className="mb-8 mt-5 max-w-2xl text-lg">
        You don't need to be in crisis to call. If you are in immediate danger, call 112 in India, 911 in the US, or your
        local emergency number.
      </p>
      <Helplines />
      <div className="mt-14 grid gap-4 lg:grid-cols-2">
        <a href="#therapists" className="rounded-3xl bg-violet p-7 hover:bg-violet/80">
          <h2 className="text-3xl">Find a therapist</h2>
          <p className="mt-2">For ongoing support, near you or online.</p>
        </a>
        <a href="#read/helping-a-friend" className="rounded-3xl bg-violet p-7 hover:bg-violet/80">
          <h2 className="text-3xl">Worried about someone else?</h2>
          <p className="mt-2">How to ask, and what to do next.</p>
        </a>
      </div>
    </div>
  );
}
