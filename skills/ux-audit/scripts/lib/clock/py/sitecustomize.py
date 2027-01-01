# Found by Python by itself when its folder stands on PYTHONPATH (audit.mjs clock says how): "today" then goes by the file that UX_AUDIT_CLOCK names, also
# while the program runs. `time.monotonic` and timers stay real. A file that is not there moves nothing.
import importlib.machinery
import importlib.util
import os
import sys


def _move(file):
    import copyreg
    import datetime as module
    import json
    import time

    real_time, real_ns, monotonic = time.time, time.time_ns, time.monotonic
    state = [0.0, -1e9]

    def shift():
        at = monotonic()
        if at - state[1] >= 0.25:
            state[1] = at
            try:
                with open(file, encoding='utf-8') as said:
                    state[0] = json.load(said)['shift'] / 1000
            except FileNotFoundError:
                state[0] = 0.0
            except Exception:
                pass
        return state[0]

    time.time = lambda: real_time() + shift()
    time.time_ns = lambda: real_ns() + int(shift() * 1e9)
    for name in ('localtime', 'gmtime', 'ctime'):
        def moved(seconds=None, _real=getattr(time, name)):
            return _real(time.time() if seconds is None else seconds)
        setattr(time, name, moved)
    real_asctime, real_strftime = time.asctime, time.strftime
    time.asctime = lambda at=None: real_asctime(time.localtime() if at is None else at)
    time.strftime = lambda form, at=None: real_strftime(form, time.localtime() if at is None else at)

    # `date` and `datetime` are written in C and take no new `now`: the module gets classes of its own, to which the old ones belong too
    Date, DateTime = module.date, module.datetime

    class Same(type):
        def __instancecheck__(cls, one):
            real = cls.__dict__.get('_real')
            return isinstance(one, real) if real else type.__instancecheck__(cls, one)

        def __subclasscheck__(cls, one):
            real = cls.__dict__.get('_real')
            return issubclass(one, real) if real else type.__subclasscheck__(cls, one)

    def shown(self, real):
        said = real.__repr__(self)
        return said if said.startswith('datetime.') else 'datetime.' + said

    class date(Date, metaclass=Same):
        _real = Date
        __slots__ = ()

        @classmethod
        def today(cls):
            return cls.fromtimestamp(time.time())

        def __repr__(self):
            return shown(self, Date)

    class datetime(DateTime, metaclass=Same):
        _real = DateTime
        __slots__ = ()

        @classmethod
        def now(cls, tz=None):
            return cls.fromtimestamp(time.time(), tz)

        @classmethod
        def today(cls):
            return cls.fromtimestamp(time.time())

        @classmethod
        def utcnow(cls):
            return cls.fromtimestamp(time.time(), module.timezone.utc).replace(tzinfo=None)

        def __repr__(self):
            return shown(self, DateTime)

    for own in (date, datetime):
        own.__module__, own.__qualname__ = 'datetime', own.__name__
    module.date, module.datetime = date, datetime
    # one that was made elsewhere (by a driver of a database) is still written and copied
    copyreg.pickle(Date, lambda one: (date, one.__reduce__()[1]))
    copyreg.pickle(DateTime, lambda one: (datetime, one.__reduce__()[1]))
    try:
        import sqlite3
        sqlite3.register_adapter(Date, lambda one: one.isoformat())
        sqlite3.register_adapter(DateTime, lambda one: one.isoformat(' '))
    except ImportError:
        pass
    try:
        with open(file + '.seen', 'a', encoding='utf-8') as marks:
            marks.write(json.dumps({'pid': os.getpid(), 'what': 'python', 'at': int(real_time() * 1000)}) + '\n')
    except OSError:
        pass


if os.environ.get('UX_AUDIT_CLOCK'):
    try:
        _move(os.environ['UX_AUDIT_CLOCK'])
    except Exception as error:  # never the fall of a server
        sys.stderr.write('ux-audit: the clock of this program could not be moved (%s)\n' % type(error).__name__)

# one of the project's own, which this file stands in front of, runs as before
_here = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.machinery.PathFinder.find_spec('sitecustomize', [p for p in sys.path if os.path.abspath(p or '.') != _here])
if _spec and _spec.loader:
    _spec.loader.exec_module(importlib.util.module_from_spec(_spec))
