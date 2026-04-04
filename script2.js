fetch('data.json')
      .then(response => response.json())
      .then(data => create(data)) // Pass the fetched data to the create function
      .catch(error => console.error('Error loading JSON:', error));

function create(data) {
  const f3Chart = f3.createChart('#FamilyChart', data)
    .setTransitionTime(500)
    .setCardXSpacing(360)
    .setCardYSpacing(150)
    .setOrientationHorizontal()  //.setOrientationVertical()
    .setSingleParentEmptyCard(true, {label: 'ADD'})

  const f3Card = f3Chart.setCard(f3.CardHtml)
    .setCardDisplay([["name"],[]])
    .setCardDim({"width":270,"height":85})
    .setMiniTree(true)
    .setStyle('imageRect')
    .setOnHoverPathToMain()

  
  /*
  const f3EditTree = f3Chart.editTree()
    .fixed(true)
    .setFields(["avatar","name","birth year","death year"])
    .setEditFirst(false)
  
  f3EditTree.setNoEdit()
  
  f3Card.setOnCardClick((e, d) => {
    f3EditTree.open(d)
    if (f3EditTree.isAddingRelative()) return
    f3Card.onCardClickDefault(e, d)
  })
  

  f3Chart.updateTree({initial: true})
  f3EditTree.open(f3Chart.getMainDatum())
  */

  f3Chart.updateTree({initial: true})
}