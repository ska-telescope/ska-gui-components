Usage
~~~~~

.. admonition:: Configuration Addition

    This repository is available from the Central Artefact Repository ( CAR ), so the following needs 
    to be executed from the repository that needs to use this library

    - `npm config set @ska-telescope:registry https://artefact.skao.int/repository/npm-internal/`

.. admonition:: Update the CI/CD processor

    As the library is in an SKAO location, the .gitlab-ci.yml should be amended to the following so 
    that the Ci/CD build will complete

    - `npm config set @ska-telescope:registry https://artefact.skao.int/repository/npm-internal/`
    - `yarn build`  ( npm can be used here as an alternative )

.. admonition:: Required addition to packagejson 

    As these are designed for use with React applications, the following needs to be run so that 
    the library is added to the package.json 

    - `yarn add @ska-telescope/ska-gui-components`   ( npm can be used as an alternative )

.. admonition:: Addition into the JS/TS code

    Implementation of the specific components vary and are detailed in later documentation, 
    but the following format will need to be added at the top of each file where a component is to be used

    - `import { ??????? } from "@ska-telescope/ska-gui-components";`


.. admonition:: Page layout

    To work across window sizes and browser zoom levels, lay the page out as a column rather than
    fixing the header and footer to the window and guessing their heights with spacers:

    - Use ``AppWrapper layout="flex"``, or ``Header position="sticky"`` and ``Footer position="static"``
      inside a ``display: flex; flexDirection: column; minHeight: 100dvh`` container, with the main
      content set to ``flex: 1; minWidth: 0``
    - Don't put fixed pixel widths or heights on layout containers; let content set the size, and
      use ``maxWidth``/``maxHeight`` where a limit is needed
    - Give every Grid ``size`` that isn't 12 a larger breakpoint too, e.g. ``size={{ xs: 12, md: 6 }}``,
      so columns stack on narrow screens
